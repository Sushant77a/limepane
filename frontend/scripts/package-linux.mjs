import { execFileSync } from 'node:child_process'
import { cp, mkdir, mkdtemp, readFile, rename, rm, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { dirname, join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'

if (process.platform !== 'linux') {
  throw new Error('Build the Linux package on Linux.')
}

const root = fileURLToPath(new URL('../', import.meta.url))
const release = join(root, 'release')
const require = createRequire(import.meta.url)
const runtime = require('electron')
const { name, productName, desktopName, version, main } = JSON.parse(
  await readFile(join(root, 'package.json'), 'utf8'),
)
const output = join(release, `${productName}-linux-${process.arch}`)

// Include dependencies that load WASM, native binaries, or other files at runtime.
const { dependencies } = JSON.parse(execFileSync('npm', ['ls', '--omit=dev', '--all', '--long', '--json'], {
  cwd: root,
  encoding: 'utf8',
}))
const runtimeModules = new Set()
function collectRuntimeModules(dependency) {
  if (!dependency.path || runtimeModules.has(dependency.path)) return
  runtimeModules.add(dependency.path)
  for (const child of Object.values(dependency.dependencies ?? {})) collectRuntimeModules(child)
}
for (const name of ['tesseract.js', '@tesseract.js-data/eng', '@lydell/node-pty']) {
  collectRuntimeModules(dependencies[name])
}

await mkdir(release, { recursive: true })
const staging = await mkdtemp(join(release, `.${name}-`))
try {
  await cp(dirname(runtime), staging, { recursive: true, verbatimSymlinks: true })
  await rename(join(staging, 'electron'), join(staging, name))
  const app = join(staging, 'resources', 'app')
  await mkdir(app, { recursive: true })
  await writeFile(
    join(app, 'package.json'),
    JSON.stringify({ name, productName, desktopName, version, main }, null, 2) + '\n',
  )
  await cp(join(root, 'out'), join(app, 'out'), { recursive: true })
  await cp(join(root, 'assets'), join(app, 'assets'), { recursive: true })
  for (const path of runtimeModules) {
    await cp(path, join(app, relative(root, path)), { recursive: true })
  }
  const licenses = join(staging, 'third-party-licenses')
  await cp(join(root, '..', 'LICENSE.md'), join(staging, `LICENSE-${name.toUpperCase()}.md`))
  await cp(join(root, 'licenses'), licenses, { recursive: true })
  await rename(join(app, 'out', 'renderer', 'LICENSE.renderer.md'), join(licenses, 'renderer.md'))
  await rm(output, { recursive: true, force: true })
  await rename(staging, output)
  console.log(`Packaged ${productName} at ${join(output, name)}`)
} finally {
  await rm(staging, { recursive: true, force: true })
}
