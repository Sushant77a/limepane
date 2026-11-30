import { useEffect, useRef, useState, type FormEvent } from 'react'
import { ArrowRight, ChevronLeft, ChevronRight, Layers, Pause, Play, RotateCcw, SlidersHorizontal } from 'lucide-react'
import { LogicBoard, roleIcons } from './LogicBoard'
import { exampleFromQuestion, lessons, matchQuestion, type Lesson } from './lessons'
import type { Example, TileRole, Trace } from './trace'

const initial = lessons[0]

export default function DsaStudio() {
  const main = useRef<HTMLElement>(null)
  const [lesson, setLesson] = useState(initial)
  const [trace, setTrace] = useState<Trace>(() => initial.run(initial.sample))
  const [example, setExample] = useState<Example>(initial.sample)
  const [question, setQuestion] = useState('')
  const [questionError, setQuestionError] = useState('')
  const [exampleError, setExampleError] = useState('')
  const [editing, setEditing] = useState(false)
  const [flat, setFlat] = useState(false)
  const [playing, setPlaying] = useState(false)
  const [index, setIndex] = useState(0)
  const last = trace.steps.length - 1
  const step = trace.steps[index]

  useEffect(() => {
    if (!playing || index >= last) return
    const timer = window.setTimeout(() => {
      setIndex(index + 1)
      if (index + 1 === last) setPlaying(false)
    }, 1800)
    return () => window.clearTimeout(timer)
  }, [playing, index, last])

  function seek(next: number) {
    setPlaying(false)
    setIndex(Math.min(last, Math.max(0, next)))
  }

  function load(next: Lesson, input: Example) {
    setTrace(next.run(input))
    setLesson(next)
    setExample(input)
    setPlaying(false)
    setIndex(0)
    setExampleError('')
    setEditing(false)
  }

  function selectLesson(next: Lesson) {
    load(next, next.sample)
    setQuestionError('')
    main.current?.scrollTo(0, 0)
  }

  function visualize(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const matched = matchQuestion(question)
    if (!matched) {
      setQuestionError('I couldn’t match this question to one of the lessons below. Choose a lesson to explore it.')
      return
    }
    setQuestionError('')
    const input = exampleFromQuestion(matched, question)
    try {
      load(matched, input)
    } catch (error) {
      load(matched, matched.sample)
      setExample(input)
      setEditing(true)
      setExampleError(`The board shows the sample. ${error instanceof Error ? error.message : 'Check the example inputs.'}`)
    }
  }

  function applyExample(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    try {
      load(lesson, example)
    } catch (error) {
      setExampleError(error instanceof Error ? error.message : 'Check the example inputs.')
    }
  }

  return (
    <div className="dsa-layout">
      <aside className="dsa-sidebar" aria-label="Find a lesson">
        <form className="dsa-question" onSubmit={visualize}>
          <label htmlFor="dsa-question">Your question</label>
          <p>Paste a problem or enter a concept to see how it works.</p>
          <textarea id="dsa-question" rows={5} maxLength={12000} value={question}
            placeholder="Find 23 in the sorted array [2, 5, 8, 12, 16, 23, 38]."
            onChange={(event) => { setQuestion(event.target.value); setQuestionError('') }}
          />
          <button type="submit" className="dsa-primary" disabled={!question.trim()}>Visualize <ArrowRight aria-hidden="true" /></button>
          {questionError && <p className="dsa-error" role="status">{questionError}</p>}
        </form>

        <nav className="dsa-lessons" aria-label="Lessons">
          <h2>Browse concepts</h2>
          <div className="dsa-lesson-list">
            {lessons.map((item) => (
              <button type="button" key={item.id} aria-current={item === lesson ? 'true' : undefined} onClick={() => selectLesson(item)}>
                <item.Icon aria-hidden="true" />
                {item.title}
                {item === lesson && <ChevronRight className="dsa-lesson-arrow" aria-hidden="true" />}
              </button>
            ))}
          </div>
          <select className="dsa-lesson-select" aria-label="Choose a concept" value={lesson.id} onChange={(event) => {
            const next = lessons.find((item) => item.id === event.target.value)
            if (next) selectLesson(next)
          }}>
            {lessons.map((item) => <option key={item.id} value={item.id}>{item.title}</option>)}
          </select>
        </nav>
      </aside>

      <section ref={main} className="dsa-main" aria-labelledby="dsa-lesson-title">
        <header className="dsa-lesson-header">
          <div>
            <h2 id="dsa-lesson-title">{lesson.title}</h2>
            <p>{lesson.summary}</p>
          </div>
          <button type="button" className="dsa-secondary" aria-expanded={editing} aria-controls="dsa-example" onClick={() => {
            setEditing(!editing)
            setPlaying(false)
          }}><SlidersHorizontal aria-hidden="true" /> Edit example</button>
        </header>

        <form id="dsa-example" className="dsa-example" hidden={!editing} onSubmit={applyExample}>
          <label>
            {lesson.itemsLabel ?? 'Array values'}
            <input type="text" value={example.items} maxLength={800} autoComplete="off" spellCheck={false}
              onChange={(event) => { setExample({ ...example, items: event.target.value }); setExampleError('') }} />
          </label>
          {lesson.parameterLabel && (
            <label>
              {lesson.parameterLabel}
              <input type="text" value={example.parameter} maxLength={16} autoComplete="off" spellCheck={false}
                onChange={(event) => { setExample({ ...example, parameter: event.target.value }); setExampleError('') }} />
            </label>
          )}
          <button type="submit" className="dsa-primary">Apply example</button>
          {exampleError && <p className="dsa-error" role="alert">{exampleError}</p>}
        </form>

        <div className="dsa-workbench">
          <div className="dsa-stage">
            <div className="dsa-stage-top">
              <div className="dsa-legend" aria-label="Tile meanings">
                {Object.entries(lesson.legend).map(([role, label]) => {
                  const Icon = roleIcons[role as Exclude<TileRole, 'idle'>]
                  return <span key={role} data-role={role}><Icon aria-hidden="true" />{label}</span>
                })}
              </div>
              <button type="button" className="dsa-secondary" aria-pressed={flat} onClick={() => setFlat(!flat)}>
                <Layers aria-hidden="true" /> Top view
              </button>
            </div>
            <LogicBoard tiles={step.tiles} edges={trace.edges} flat={flat} legend={lesson.legend} />
            <div className="dsa-playback" role="group" aria-label="Playback">
              <div className="dsa-playback-buttons">
                <button type="button" className="dsa-icon-button" aria-label="Restart" title="Restart" disabled={index === 0} onClick={() => seek(0)}><RotateCcw aria-hidden="true" /></button>
                <button type="button" className="dsa-icon-button" aria-label="Previous step" title="Previous step" disabled={index === 0} onClick={() => seek(index - 1)}><ChevronLeft aria-hidden="true" /></button>
                <button type="button" className="dsa-primary dsa-play" aria-label={playing ? 'Pause' : 'Play'} title={playing ? 'Pause' : 'Play'} disabled={last === 0} onClick={() => {
                  if (!playing && index === last) setIndex(0)
                  setPlaying(!playing)
                }}>{playing ? <Pause aria-hidden="true" /> : <Play aria-hidden="true" />}</button>
                <button type="button" className="dsa-icon-button" aria-label="Next step" title="Next step" disabled={index === last} onClick={() => seek(index + 1)}><ChevronRight aria-hidden="true" /></button>
              </div>
              <input type="range" min={0} max={last} value={index} disabled={last === 0} aria-label="Step" aria-valuetext={`Step ${index + 1} of ${last + 1}`} onChange={(event) => seek(Number(event.target.value))} />
              <output>Step {index + 1} of {last + 1}</output>
            </div>
          </div>

          <div className="dsa-notes">
            <div className="dsa-step">
              <div aria-live={playing ? 'off' : 'polite'}>
                <h3>{step.title}</h3>
                <p>{step.detail}</p>
              </div>
              <dl className="dsa-facts">
                {step.facts.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
              </dl>
            </div>
            <section className="dsa-code" aria-labelledby="dsa-code-title">
              <h3 id="dsa-code-title">Pseudocode</h3>
              <pre><code>{lesson.code.map((line, position) => (
                <span key={position} aria-current={position === step.line ? 'step' : undefined}>{line}</span>
              ))}</code></pre>
            </section>
            <section className="dsa-reasoning">
              <h3>Why it works</h3>
              <p>{lesson.reasoning}</p>
              <dl className="dsa-complexity">
                <div><dt>Time</dt><dd>{lesson.time}</dd></div>
                <div><dt>Extra space</dt><dd>{lesson.space}</dd></div>
              </dl>
            </section>
          </div>
        </div>
      </section>
    </div>
  )
}
