import { execFile, spawn, type ChildProcess } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { once } from 'node:events'
import { constants } from 'node:fs'
import { access, mkdtemp, rm, stat } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { delimiter, isAbsolute, join } from 'node:path'
import { createInterface } from 'node:readline'
import { setTimeout as delay } from 'node:timers/promises'
import type { OpenCodeReply } from '../../shared/openCode'

const agent = 'jarvis-chat'
const requestTimeout = 90_000
const config = JSON.stringify({
  agents: {
    [agent]: {
      description: 'Text replies for the Limepane desktop assistant.',
      mode: 'primary',
      system: 'You are Limepane, a desktop chat assistant. Answer in text. Do not claim to have used tools or taken actions on the computer.',
      steps: 1,
      permissions: [{ action: '*', resource: '*', effect: 'deny' }],
    },
  },
  policies: [
    { action: 'tool.use', resource: '*', effect: 'deny' },
    // OpenCode V2 accepts these prefixes on both sides of the 2.2.3 policy migration.
    ...['mcp', 'skill', 'plugin'].map((kind) => ({ action: 'integration.use', resource: `${kind}:*`, effect: 'deny' })),
  ],
})

async function findOpenCode(home: string) {
  const paths = [
    ...(process.env.PATH ?? '').split(delimiter).filter(isAbsolute),
    join(home, '.opencode', 'bin'),
    join(home, '.local', 'bin'),
    join(home, '.bun', 'bin'),
  ]
  for (const directory of new Set(paths)) {
    const candidate = join(directory, 'opencode')
    try {
      await access(candidate, constants.X_OK)
      if ((await stat(candidate)).isFile()) return candidate
    } catch {
      // Continue searching the other installation directories.
    }
  }
}

async function privateServerUrl(server: ReturnType<typeof spawn>, signal: AbortSignal) {
  if (!server.stdout) throw new Error('OpenCode server output is unavailable.')
  const output = createInterface({ input: server.stdout })
  try {
    const [line] = await Promise.race([
      once(output, 'line', { signal }),
      once(server, 'close', { signal }).then(() => { throw new Error('OpenCode server closed.') }),
    ])
    const url = new URL(JSON.parse(line).url)
    if (url.protocol !== 'http:' || url.hostname !== '127.0.0.1' || !url.port || url.username || url.password
      || url.pathname !== '/' || url.search || url.hash) {
      throw new Error('OpenCode did not announce a private loopback server.')
    }
    return url.origin
  } finally {
    output.close()
    server.stdout.resume()
  }
}

async function closeServer(server: ChildProcess) {
  if (server.exitCode !== null || server.signalCode !== null || !server.pid) return
  const closed = once(server, 'close').catch(() => undefined)
  server.stdin?.end()
  await Promise.race([closed, delay(800, undefined, { ref: false })])
  if (server.exitCode === null && server.signalCode === null) server.kill('SIGKILL')
  await closed
}

function describeFailure(message: string) {
  if (/401|unauthori[sz]ed|api key|credentials|authenticate|sign in/i.test(message)) {
    return 'OpenCode needs a signed-in model provider. Connect or sign in from the OpenCode terminal, then retry here.'
  }
  if (/no (available )?(default )?model|model not found|model is not available/i.test(message)) {
    return 'OpenCode has no available model. Select a model in the OpenCode terminal, then retry here.'
  }
  if (/free usage limit/i.test(message)) return 'OpenCode’s free usage limit was reached. Connect another provider or select another available model in OpenCode, then retry.'
  if (/429|rate limit|usage limit|quota/i.test(message)) return 'The OpenCode model hit a rate or usage limit. Try again later.'
  if (/timed out|timeout/i.test(message)) return 'The OpenCode model timed out. Check its connection and retry.'
  return 'OpenCode couldn’t return a reply. Check its model connection in the OpenCode terminal, then retry here.'
}

function readReply(stdout: string, failed: boolean): OpenCodeReply {
  const text: string[] = []
  let error: string | undefined
  for (const line of stdout.split('\n')) {
    if (!line.startsWith('{')) continue
    try {
      const event = JSON.parse(line)
      if (event.type === 'text' && typeof event.part?.text === 'string') text.push(event.part.text)
      if (event.type === 'error') error = String(event.error?.message ?? event.error?.data?.message ?? '')
    } catch {
      // Diagnostic lines outside the JSON event stream are not replies.
    }
  }
  if (failed || error !== undefined) return { status: 'error', message: describeFailure(error ?? '') }
  const reply = text.join('\n\n').trim()
  return reply ? { status: 'success', text: reply } : { status: 'error', message: 'OpenCode finished without a text reply. Try again.' }
}

function runClient(executable: string, url: string, prompt: string, cwd: string, env: NodeJS.ProcessEnv, signal: AbortSignal) {
  return new Promise<OpenCodeReply>((resolve) => {
    const args = ['run', '--server', url, '--format', 'json', '--agent', agent, '--title', 'Limepane chat']
    const client = execFile(executable, args, { cwd, env, signal, killSignal: 'SIGKILL', maxBuffer: 512 * 1024 }, (error, stdout) => {
      resolve(readReply(stdout, error !== null))
    })
    client.stdin?.on('error', () => undefined)
    client.stdin?.end(prompt)
  })
}

export async function askOpenCode(home: string, prompt: string, cancelled: AbortSignal): Promise<OpenCodeReply> {
  const executable = await findOpenCode(home)
  if (cancelled.aborted) return { status: 'cancelled' }
  if (!executable) return { status: 'error', message: 'Limepane couldn’t find the OpenCode CLI. Install OpenCode V2 or add it to your PATH, then retry.' }

  const cwd = await mkdtemp(join(tmpdir(), 'jarvis-opencode-'))
  const deadline = AbortSignal.timeout(requestTimeout)
  const signal = AbortSignal.any([cancelled, deadline])
  let server: ChildProcess | undefined
  try {
    const env = {
      ...process.env,
      PWD: cwd,
      OPENCODE_PASSWORD: randomBytes(32).toString('base64url'),
      OPENCODE_CONFIG_CONTENT: config,
      OPENCODE_CONFIG_PROJECT_DISABLE: '1',
      OPENCODE_DISABLE_FILEWATCHER: '1',
      OPENCODE_FILEWATCHER_DISABLE: '1',
      OPENCODE_DISABLE_FFF: '1',
    }
    const serverProcess = spawn(executable, ['serve', '--stdio', '--hostname', '127.0.0.1', '--port', '0'], {
      cwd, env, stdio: ['pipe', 'pipe', 'ignore'],
    })
    server = serverProcess
    server.stdin?.on('error', () => undefined)
    const url = await privateServerUrl(serverProcess, AbortSignal.any([signal, AbortSignal.timeout(15_000)]))
    const reply = await runClient(executable, url, prompt, cwd, env, signal)
    if (cancelled.aborted) return { status: 'cancelled' }
    if (deadline.aborted) return { status: 'error', message: 'OpenCode took too long to reply. Check its model connection and retry.' }
    return reply
  } catch {
    if (cancelled.aborted) return { status: 'cancelled' }
    return { status: 'error', message: 'Limepane couldn’t start a private OpenCode session. Check that OpenCode V2 runs in the terminal, then retry here.' }
  } finally {
    if (server) await closeServer(server)
    await rm(cwd, { recursive: true, force: true }).catch(() => undefined)
  }
}
