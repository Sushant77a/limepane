import { useCallback, useEffect, useRef, useState, type CSSProperties, type FormEvent } from 'react'
import { Activity, ArrowUp, Atom, FileText, History, Mic, MicOff, PanelRight, RotateCcw, SlidersHorizontal, Sparkles, Square, Timer, X, type LucideIcon } from 'lucide-react'
import { defaultFocusMinutes, isFocusDuration, maxFocusMinutes, type FocusTimerState } from '../../../../shared/focusTimer'
import { maxOpenCodePromptLength, type OpenCodeReply } from '../../../../shared/openCode'
import { DesktopTools } from '../desktop/DesktopTools'
import { useDesktopStatus } from '../desktop/useDesktopStatus'
import { useMediaControls } from '../desktop/useMediaControls'
import { readFocusCommand } from '../focus/focusCommands'
import { FocusTime } from '../focus/FocusTime'
import { useFocusTimer } from '../focus/useFocusTimer'
import { FileQuestion } from '../preview/FileQuestion'
import { QuickSummon } from '../preview/QuickSummon'
import { ModelSettings } from '../settings/ModelSettings'
import { modelNames, readModelPreferences, saveModelPreferences, type ModelPreferences } from '../settings/modelPreferences'
import { WeatherClock } from '../weather/WeatherClock'
import { WorkspaceTools } from '../workspace/WorkspaceTools'
import { useTodoTasks } from '../workspace/useTodoTasks'
import { CommandCards } from './CommandCards'
import { ActivityGroup } from './ActivityGroup'
import { sampleCommands } from './sampleCommands'
import { VoiceOrb } from './VoiceOrb'
import { WindowControls } from './WindowControls'
import './command-center.css'

type PreviewState = 'idle' | 'listening' | 'thinking' | 'speaking'
type ActivityEntry = { title: string; Icon: LucideIcon; detail?: string }
type PreviewRequest = { reply: string; entries: ActivityEntry[]; requiresModel?: boolean }
type LastRequest = { kind: 'preview'; preview: PreviewRequest } | { kind: 'opencode'; prompt: string }

const statusText: Record<PreviewState, string> = {
  idle: 'Standing by',
  listening: 'Listening (demo)',
  thinking: 'Thinking',
  speaking: 'Speaking (demo)',
}

const activityVisibilityKey = 'jarvis.activity-panel-open'
const orbColors = ['#b8f25c', '#4adee9', '#508cff', '#9671ff', '#ee6ac3', '#fa8065', '#f4ba57']

function readActivityVisibility() {
  try {
    return localStorage.getItem(activityVisibilityKey) !== 'false'
  } catch {
    return true
  }
}

export function CommandCenter({ hidden, onOpenDsa }: {
  hidden: boolean
  onOpenDsa: (launcher: HTMLButtonElement) => void
}) {
  const [status, setStatus] = useState<PreviewState>('idle')
  const [command, setCommand] = useState('')
  const [reply, setReply] = useState('')
  const [replySource, setReplySource] = useState<string | null>(null)
  const [lastRequest, setLastRequest] = useState<LastRequest | null>(null)
  const [activity, setActivity] = useState<ActivityEntry[]>([sampleCommands[0], sampleCommands[2]])
  const [preferences, setPreferences] = useState(readModelPreferences)
  const [primaryOffline, setPrimaryOffline] = useState(false)
  const [activityOpen, setActivityOpen] = useState(readActivityVisibility)
  const [orbGlow, setOrbGlow] = useState<{ id: number; color: string } | null>(null)
  const timeout = useRef<number | undefined>(undefined)
  const openCodeRequest = useRef<{ prompt: string } | null>(null)
  const previousOrbColor = useRef<string | null>(null)
  const orbGlowId = useRef(0)
  const activityToggle = useRef<HTMLButtonElement>(null)
  const notesLauncher = useRef<HTMLButtonElement>(null)
  const terminalLauncher = useRef<HTMLButtonElement>(null)
  const focusDialog = useRef<HTMLDialogElement>(null)
  const previousFocusStatus = useRef<FocusTimerState['status']>(undefined)
  const focusTimer = useFocusTimer()
  const todo = useTodoTasks()
  const pc = useDesktopStatus(!hidden, window.jarvisDesktop?.pcStatus)
  const media = useMediaControls(!hidden)
  const activeModel = primaryOffline ? preferences.secondary : preferences.primary
  const activeModelRef = useRef(activeModel)
  const liveOpenCode = preferences.primary === 'opencode-cli' && !primaryOffline
  const waitingForOpenCode = status === 'thinking' && lastRequest?.kind === 'opencode'
  const modelStatus = primaryOffline ? (activeModel ? 'Secondary preview' : 'Simulated outage')
    : liveOpenCode ? 'Typed chat' : 'Preview only'

  useEffect(() => () => window.clearTimeout(timeout.current), [])
  useEffect(() => { activeModelRef.current = activeModel }, [activeModel])

  function changeActivityVisibility(open: boolean) {
    setActivityOpen(open)
    try {
      localStorage.setItem(activityVisibilityKey, String(open))
    } catch {
      // The panel choice remains available in the current session.
    }
  }

  function changePreferences(next: ModelPreferences) {
    if (next.primary !== preferences.primary) setPrimaryOffline(false)
    setPreferences(next)
    saveModelPreferences(next)
  }

  const recordActivity = useCallback((entries: ActivityEntry[]) => {
    setActivity((items) => [
      ...entries,
      ...items.filter((item) => !entries.some((entry) => entry.title === item.title)),
    ].slice(0, 3))
  }, [])

  const focusState = focusTimer.state
  useEffect(() => {
    if (!focusState) return
    const previous = previousFocusStatus.current
    const { status, minutes } = focusState
    previousFocusStatus.current = status
    if (status === 'ready' && !previous) return
    const details = {
      ready: 'Timer reset',
      running: previous === 'paused' ? 'Timer resumed' : `${minutes}-minute session started`,
      paused: 'Timer paused',
      complete: `${minutes}-minute session completed`,
    }
    recordActivity([{ title: 'Focus Time', Icon: Timer, detail: details[status] }])
  }, [focusState, recordActivity])

  function openFocusTimer() {
    focusDialog.current?.showModal()
  }

  function cancelOpenCode() {
    if (!openCodeRequest.current) return false
    openCodeRequest.current = null
    void window.jarvisOpenCode?.stop().catch(() => undefined)
    return true
  }

  function runPreview(request: PreviewRequest) {
    cancelOpenCode()
    window.clearTimeout(timeout.current)
    setLastRequest({ kind: 'preview', preview: request })
    setReply('')
    setReplySource(null)
    setStatus('thinking')
    timeout.current = window.setTimeout(() => {
      const model = request.requiresModel ? activeModelRef.current : null
      if (request.requiresModel && !model) {
        setStatus('idle')
        setReply('The primary model is unavailable. Choose a secondary model in Settings or end the simulated outage.')
        return
      }

      setReply(request.reply)
      setReplySource(model ? `${modelNames[model]} (preview)` : null)
      recordActivity(request.entries.map((entry) => ({
        ...entry,
        detail: entry.detail ?? (model ? `Simulated · ${modelNames[model]}` : 'Simulated'),
      })))
      setStatus('speaking')
      timeout.current = window.setTimeout(() => setStatus('idle'), 950)
    }, 450)
  }

  async function runOpenCode(prompt: string) {
    if (openCodeRequest.current) return
    window.clearTimeout(timeout.current)
    const request = { prompt }
    const api = window.jarvisOpenCode
    openCodeRequest.current = request
    setLastRequest({ kind: 'opencode', prompt })
    setReply('')
    setReplySource(null)
    setStatus('thinking')
    const result: OpenCodeReply = api
      ? await api.ask(prompt).catch(() => ({ status: 'error', message: 'Limepane couldn’t reach OpenCode. Retry the request.' }))
      : { status: 'error', message: 'Open the Limepane desktop app to send prompts through OpenCode.' }
    if (openCodeRequest.current !== request) return
    openCodeRequest.current = null
    setStatus('idle')
    if (result.status === 'cancelled') {
      setReply('OpenCode reply stopped.')
      return
    }
    setReplySource(modelNames['opencode-cli'])
    setReply(result.status === 'success' ? result.text : result.message)
    recordActivity([{ title: 'OpenCode reply', Icon: Sparkles, detail: result.status === 'success' ? 'Completed' : 'Failed' }])
  }

  function runExample(sample: (typeof sampleCommands)[number]) {
    runPreview({ reply: sample.reply, entries: [sample], requiresModel: true })
  }

  function runCommand(value: string) {
    const prompt = value.trim()
    if (!prompt || openCodeRequest.current) return

    setCommand('')
    const focusCommand = readFocusCommand(prompt)
    if (focusCommand) {
      void runFocusCommand(focusCommand)
      return
    }
    if (liveOpenCode) {
      void runOpenCode(prompt)
      return
    }
    const normalized = prompt.toLowerCase()
    const sample = sampleCommands.find(({ match }) => match.test(normalized))
    if (!sample) {
      window.clearTimeout(timeout.current)
      setStatus('idle')
      setLastRequest(null)
      setReplySource(null)
      setReply(primaryOffline
        ? 'Simulated outage is on. Turn it off and select OpenCode CLI in Settings to send a live prompt.'
        : 'Local Qwen is a preview selection. Select OpenCode CLI in Settings for typed AI replies.')
      return
    }
    runExample(sample)
  }

  async function runFocusCommand(command: NonNullable<ReturnType<typeof readFocusCommand>>) {
    window.clearTimeout(timeout.current)
    setStatus('idle')
    setLastRequest(null)
    setReplySource(null)
    setReply('')
    if (command.type === 'open') {
      openFocusTimer()
      return
    }
    const action = command.type === 'start-default'
      ? { type: 'start' as const, minutes: focusState?.minutes ?? defaultFocusMinutes }
      : command
    if (action.type === 'start' && !isFocusDuration(action.minutes)) {
      setReply(`Choose a focus duration from 1 to ${maxFocusMinutes} minutes.`)
      return
    }
    const next = await focusTimer.apply(action)
    if (!next) {
      openFocusTimer()
      return
    }
    if (action.type === 'start') {
      if (next.status === 'paused') setReply('A focus session is paused. Resume or reset it first.')
      else if (focusState?.status === 'running' && next.status === 'running' && focusState.endsAt === next.endsAt) {
        setReply('A focus session is already running.')
      } else setReply(`Started a ${next.minutes}-minute focus session.`)
    } else if (action.type === 'pause') {
      setReply(next.status === 'paused' ? 'Focus timer paused.' : 'There’s no running focus session to pause.')
    } else if (action.type === 'resume') {
      setReply(focusState?.status === 'paused' && next.status === 'running'
        ? 'Focus timer resumed.' : 'There’s no paused focus session to resume.')
    } else {
      setReply('Focus timer reset.')
    }
  }

  function previewFileQuestion(filename: string, question: string) {
    runPreview({
      reply: `File preview ready for “${filename}”.\nQuestion: ${question}`,
      entries: [{ title: 'File question', Icon: FileText, detail: filename }],
    })
  }

  function stopReply() {
    const live = cancelOpenCode()
    window.clearTimeout(timeout.current)
    setStatus('idle')
    setReply(live ? 'OpenCode reply stopped.' : 'Preview stopped.')
    setReplySource(null)
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    runCommand(command)
  }

  function tryMicrophone() {
    if (openCodeRequest.current) return
    window.clearTimeout(timeout.current)
    if (status === 'listening') {
      setStatus('idle')
      setReply('')
      return
    }
    setStatus('listening')
    setLastRequest(null)
    setReplySource(null)
    setReply('Sample transcript: “Give me a daily briefing.”')
    timeout.current = window.setTimeout(() => runExample(sampleCommands[0]), 1000)
  }

  function activateOrb() {
    const choices = orbColors.filter((color) => color !== previousOrbColor.current)
    const color = choices[Math.floor(Math.random() * choices.length)]
    previousOrbColor.current = color
    setOrbGlow({ id: ++orbGlowId.current, color })
    tryMicrophone()
  }

  return (
    <main className="jr-app jr-home-app" hidden={hidden} data-state={status} aria-label="Limepane Command Center">
      {orbGlow && (
        <div
          key={orbGlow.id}
          className="jr-orb-glow"
          aria-hidden="true"
          style={{ '--orb-glow-color': orbGlow.color } as CSSProperties}
          onAnimationEnd={() => setOrbGlow(null)}
        />
      )}
      <header className="jr-top">
        <div className="jr-brand">
          <span className="jr-logo"><Atom aria-hidden="true" /></span>
          <span>LIMEPANE<small>Personal assistant</small></span>
        </div>
        <WeatherClock />
        <div className="jr-top-actions">
          <span className="jr-demo"><span aria-hidden="true" />UI preview</span>
          {!hidden && <QuickSummon onSubmit={runCommand} maxLength={liveOpenCode ? maxOpenCodePromptLength : 160} />}
          <button
            ref={activityToggle}
            type="button"
            className="jr-settings-trigger jr-activity-toggle"
            aria-controls="jr-activity-panel"
            aria-expanded={activityOpen}
            aria-label={activityOpen ? 'Hide Activity panel' : 'Show Activity panel'}
            title={activityOpen ? 'Hide Activity panel' : 'Show Activity panel'}
            onClick={() => changeActivityVisibility(!activityOpen)}
          >
            <PanelRight aria-hidden="true" /> <span>Activity</span>
          </button>
          <ModelSettings
            preferences={preferences}
            primaryOffline={primaryOffline}
            onPreferencesChange={changePreferences}
            onPrimaryOfflineChange={setPrimaryOffline}
          />
          {!hidden && <WindowControls />}
        </div>
      </header>

      <div className="jr-layout" data-activity-open={activityOpen}>
        <section className="jr-stage" aria-label="Voice and text commands">
          {!hidden && <VoiceOrb active={status !== 'idle'} listening={status === 'listening'} onActivate={activateOrb} />}
          <div className="jr-command">
            <div className="jr-greeting">
              <div className="jr-status-strip">
                <span className="jr-state" role="status"><b aria-hidden="true" />{waitingForOpenCode ? 'Waiting for OpenCode' : statusText[status]}</span>
                <span className="jr-model-status" data-offline={!activeModel} role="status" aria-label="Model status">
                  {modelNames[activeModel ?? preferences.primary]} · {modelStatus}
                </span>
              </div>
              <h1>At your command.</h1>
              <p>Click the orb or type a command.</p>
            </div>
            <div aria-live="polite">
              {reply && (
                <div className="jr-response">
                  <div className="jr-response-header">
                    <div className="jr-answer-label">
                      <Sparkles aria-hidden="true" /> Limepane{replySource ? ` · ${replySource}` : ''}
                    </div>
                    {lastRequest && status === 'idle' && (
                      <button type="button" className="jr-retry" onClick={() => {
                        if (lastRequest.kind === 'opencode') void runOpenCode(lastRequest.prompt)
                        else runPreview(lastRequest.preview)
                      }}>
                        <RotateCcw aria-hidden="true" /> Retry
                      </button>
                    )}
                  </div>
                  <p className={replySource === modelNames['opencode-cli'] ? 'jr-live-reply' : undefined}
                    tabIndex={replySource === modelNames['opencode-cli'] ? 0 : undefined}>{reply}</p>
                </div>
              )}
            </div>
            <form className="jr-form" onSubmit={submit}>
              <button
                type="button"
                className="jr-mic"
                aria-label={status === 'listening' ? 'Stop voice demo' : 'Try voice demo'}
                onClick={tryMicrophone}
              >
                <Mic aria-hidden="true" />
              </button>
              <input
                aria-label="Command"
                placeholder={liveOpenCode ? 'Ask OpenCode…' : 'Type a command…'}
                autoComplete="off"
                maxLength={liveOpenCode ? maxOpenCodePromptLength : 160}
                value={command}
                onChange={(event) => setCommand(event.target.value)}
              />
              {status === 'idle' ? (
                <button type="submit" className="jr-send" aria-label="Send command"><ArrowUp aria-hidden="true" /></button>
              ) : (
                <button type="button" className="jr-send" aria-label={waitingForOpenCode ? 'Stop OpenCode reply' : 'Stop preview'} title="Stop" onClick={stopReply}>
                  <Square aria-hidden="true" />
                </button>
              )}
            </form>
            <div className="jr-quick" aria-label="Example commands">
              {sampleCommands.filter(({ shortcut }) => shortcut).map((sample) => (
                <button key={sample.command} type="button" onClick={() => runExample(sample)}>
                  <sample.Icon aria-hidden="true" /> {sample.shortcut}
                </button>
              ))}
              <FileQuestion onAsk={previewFileQuestion} />
            </div>
          </div>
        </section>

        <CommandCards todo={todo} pc={pc} media={media} onOpenDsa={onOpenDsa} active={!hidden}
          focusTime={<FocusTime timer={focusTimer} dialog={focusDialog} />}
          onOpenTerminal={() => terminalLauncher.current?.click()}
          onOpenNotes={() => notesLauncher.current?.click()} />

        <aside id="jr-activity-panel" className="jr-activity" aria-label="Activity">
          <div className="jr-activity-header">
            <Activity aria-hidden="true" /><h2>Activity</h2>
            <button type="button" className="jr-activity-close" aria-label="Close Activity panel" title="Close Activity panel" onClick={() => {
              changeActivityVisibility(false)
              activityToggle.current?.focus()
            }}>
              <X aria-hidden="true" />
            </button>
          </div>
          <ActivityGroup title="Recent activity" icon={History} tone="lime">
            <ol className="jr-log" aria-label="Latest commands">
              {activity.map(({ title, Icon, detail }) => (
                <li key={title} className="jr-entry">
                  <span className="jr-entry-mark"><Icon aria-hidden="true" /></span>
                  <div><strong>{title}</strong><small>{detail ?? 'Simulated'}</small></div>
                </li>
              ))}
            </ol>
          </ActivityGroup>
          <ActivityGroup title="System & media" icon={SlidersHorizontal} tone="sky">
            <DesktopTools pc={pc} media={media} />
          </ActivityGroup>
          <WorkspaceTools onOpenFocusTimer={openFocusTimer} onOpenDsa={onOpenDsa} todo={todo}
            notesLauncher={notesLauncher} terminalLauncher={terminalLauncher} />
          <div className="jr-audio"><MicOff aria-hidden="true" />Microphone disconnected</div>
        </aside>
      </div>
    </main>
  )
}
