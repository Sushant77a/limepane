import { useEffect, useRef, useState, type CSSProperties, type FormEvent } from 'react'
import { Activity, ArrowUp, Atom, FileText, ListChecks, Mic, MicOff, PanelRight, RotateCcw, Sparkles, Square, X, type LucideIcon } from 'lucide-react'
import { DesktopTools } from '../desktop/DesktopTools'
import { useDesktopStatus } from '../desktop/useDesktopStatus'
import { useMediaControls } from '../desktop/useMediaControls'
import { FileQuestion } from '../preview/FileQuestion'
import { QuickSummon } from '../preview/QuickSummon'
import { ModelSettings } from '../settings/ModelSettings'
import { modelNames, readModelPreferences, saveModelPreferences, type ModelPreferences, type ModelProvider } from '../settings/modelPreferences'
import { WeatherClock } from '../weather/WeatherClock'
import { WorkspaceTools } from '../workspace/WorkspaceTools'
import { useTodoTasks } from '../workspace/useTodoTasks'
import { CommandCards } from './CommandCards'
import { sampleCommands } from './sampleCommands'
import { VoiceOrb } from './VoiceOrb'
import { WindowControls } from './WindowControls'
import './command-center.css'

type PreviewState = 'idle' | 'listening' | 'thinking' | 'speaking'
type ActivityEntry = { title: string; Icon: LucideIcon; detail?: string }
type PreviewRequest = { reply: string; entries: ActivityEntry[]; requiresModel?: boolean }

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
  const [replyModel, setReplyModel] = useState<ModelProvider | null>(null)
  const [lastRequest, setLastRequest] = useState<PreviewRequest | null>(null)
  const [activity, setActivity] = useState<ActivityEntry[]>([sampleCommands[0], sampleCommands[3], sampleCommands[1]])
  const [preferences, setPreferences] = useState(readModelPreferences)
  const [primaryOffline, setPrimaryOffline] = useState(false)
  const [activityOpen, setActivityOpen] = useState(readActivityVisibility)
  const [orbGlow, setOrbGlow] = useState<{ id: number; color: string } | null>(null)
  const timeout = useRef<number | undefined>(undefined)
  const previousOrbColor = useRef<string | null>(null)
  const orbGlowId = useRef(0)
  const activityToggle = useRef<HTMLButtonElement>(null)
  const notesLauncher = useRef<HTMLButtonElement>(null)
  const terminalLauncher = useRef<HTMLButtonElement>(null)
  const todo = useTodoTasks()
  const pc = useDesktopStatus(!hidden, window.jarvisDesktop?.pcStatus)
  const media = useMediaControls(!hidden)
  const activeModel = primaryOffline ? preferences.secondary : preferences.primary
  const activeModelRef = useRef(activeModel)
  const modelStatus = primaryOffline ? (activeModel ? 'Secondary preview' : 'Simulated outage') : 'Preview only'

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

  function runPreview(request: PreviewRequest) {
    window.clearTimeout(timeout.current)
    setLastRequest(request)
    setReply('')
    setReplyModel(null)

    setStatus('thinking')
    timeout.current = window.setTimeout(() => {
      const model = request.requiresModel ? activeModelRef.current : null
      if (request.requiresModel && !model) {
        setStatus('idle')
        setReply('The primary model is unavailable. Choose a secondary model in Settings or end the simulated outage.')
        return
      }

      setReply(request.reply)
      setReplyModel(model)
      const entries = request.entries.map((entry) => ({
        ...entry,
        detail: entry.detail ?? (model ? `Simulated · ${modelNames[model]}` : 'Simulated'),
      }))
      setActivity((items) => [
        ...entries,
        ...items.filter((item) => !entries.some((entry) => entry.title === item.title)),
      ].slice(0, 3))
      setStatus('speaking')
      timeout.current = window.setTimeout(() => setStatus('idle'), 950)
    }, 450)
  }

  function runCommand(value: string) {
    const normalized = value.trim().toLowerCase()
    if (!normalized) return

    setCommand('')
    if (/\b(?:start )?focus mode\b/.test(normalized)) {
      startFocusMode()
      return
    }
    const sample = sampleCommands.find(({ match }) => match.test(normalized))
    if (!sample) {
      window.clearTimeout(timeout.current)
      setStatus('idle')
      setLastRequest(null)
      setReplyModel(null)
      setReply(`Live AI replies are unavailable in this build. ${modelNames[activeModel ?? preferences.primary]} is a preview selection. Try the example commands below.`)
      return
    }
    runPreview({
      reply: sample.reply,
      entries: [sample],
      requiresModel: true,
    })
  }

  function startFocusMode() {
    runPreview({
      reply: 'Focus mode preview completed. Activity shows each step.',
      entries: [
        { ...sampleCommands[3], detail: 'Focus mode · App launch simulated' },
        { ...sampleCommands[1], detail: 'Focus mode · 25-minute timer simulated' },
      ],
    })
  }

  function previewFileQuestion(filename: string, question: string) {
    runPreview({
      reply: `File preview ready for “${filename}”.\nQuestion: ${question}`,
      entries: [{ title: 'File question', Icon: FileText, detail: filename }],
    })
  }

  function stopPreview() {
    window.clearTimeout(timeout.current)
    setStatus('idle')
    setReply('Preview stopped.')
    setReplyModel(null)
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    runCommand(command)
  }

  function tryMicrophone() {
    window.clearTimeout(timeout.current)
    if (status === 'listening') {
      setStatus('idle')
      setReply('')
      return
    }
    setStatus('listening')
    setLastRequest(null)
    setReplyModel(null)
    setReply('Sample transcript: “Give me a daily briefing.”')
    timeout.current = window.setTimeout(() => runCommand(sampleCommands[0].command), 1000)
  }

  function activateOrb() {
    const choices = orbColors.filter((color) => color !== previousOrbColor.current)
    const color = choices[Math.floor(Math.random() * choices.length)]
    previousOrbColor.current = color
    setOrbGlow({ id: ++orbGlowId.current, color })
    tryMicrophone()
  }

  return (
    <main className="jr-app jr-home-app" hidden={hidden} data-state={status} aria-label="Jarvis Command Center">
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
          <span>JARVIS<small>Personal assistant</small></span>
        </div>
        <WeatherClock />
        <div className="jr-top-actions">
          <span className="jr-demo"><span aria-hidden="true" />UI preview</span>
          {!hidden && <QuickSummon onSubmit={runCommand} />}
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
                <span className="jr-state" role="status"><b aria-hidden="true" />{statusText[status]}</span>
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
                      <Sparkles aria-hidden="true" /> Jarvis{replyModel ? ` · ${modelNames[replyModel]} (preview)` : ''}
                    </div>
                    {lastRequest && status === 'idle' && (
                      <button type="button" className="jr-retry" onClick={() => runPreview(lastRequest)}>
                        <RotateCcw aria-hidden="true" /> Retry
                      </button>
                    )}
                  </div>
                  <p>{reply}</p>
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
                placeholder="Type a command…"
                autoComplete="off"
                maxLength={160}
                value={command}
                onChange={(event) => setCommand(event.target.value)}
              />
              {status === 'idle' ? (
                <button type="submit" className="jr-send" aria-label="Send command"><ArrowUp aria-hidden="true" /></button>
              ) : (
                <button type="button" className="jr-send" aria-label="Stop preview" title="Stop" onClick={stopPreview}>
                  <Square aria-hidden="true" />
                </button>
              )}
            </form>
            <div className="jr-quick" aria-label="Example commands">
              {sampleCommands.filter(({ shortcut }) => shortcut).map(({ shortcut, command: example, Icon }) => (
                <button key={example} type="button" onClick={() => runCommand(example)}>
                  <Icon aria-hidden="true" /> {shortcut}
                </button>
              ))}
              <button type="button" onClick={startFocusMode}><ListChecks aria-hidden="true" /> Focus mode</button>
              <FileQuestion onAsk={previewFileQuestion} />
            </div>
          </div>
        </section>

        <CommandCards todo={todo} pc={pc} media={media} onOpenDsa={onOpenDsa}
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
          <ol className="jr-log" aria-label="Latest commands">
            {activity.map(({ title, Icon, detail }) => (
              <li key={title} className="jr-entry">
                <span className="jr-entry-mark"><Icon aria-hidden="true" /></span>
                <div><strong>{title}</strong><small>{detail ?? 'Simulated'}</small></div>
              </li>
            ))}
          </ol>
          <DesktopTools pc={pc} media={media} />
          <WorkspaceTools onFocusMode={startFocusMode} onOpenDsa={onOpenDsa} todo={todo}
            notesLauncher={notesLauncher} terminalLauncher={terminalLauncher} />
          <div className="jr-audio"><MicOff aria-hidden="true" />Microphone disconnected</div>
        </aside>
      </div>
    </main>
  )
}
