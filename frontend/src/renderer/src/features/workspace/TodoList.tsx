import { useRef, useState, type FormEvent } from 'react'
import { CalendarDays, ListTodo, Pencil, Plus, Trash2 } from 'lucide-react'
import { AppDialog } from '../../components/AppDialog'
import './todo-list.css'

type Task = { id: string; title: string; done: boolean; dueDate: string }

const storageKey = 'jarvis.todo-list'
const filters = ['All', 'Open', 'Completed'] as const
const weekday = new Intl.DateTimeFormat(undefined, { weekday: 'long' })
const shortDate = new Intl.DateTimeFormat(undefined, { year: 'numeric', month: 'short', day: 'numeric' })

function localDateKey(date: Date) {
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${String(date.getFullYear()).padStart(4, '0')}-${month}-${day}`
}

function isDateKey(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  return localDateKey(new Date(`${value}T12:00:00`)) === value
}

function readTasks(): Task[] {
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(storageKey) ?? '[]')
    if (!Array.isArray(stored)) return []

    return stored.flatMap((item) => {
      if (typeof item?.id !== 'string' || typeof item.title !== 'string' || typeof item.done !== 'boolean') return []
      const { id, title, done, dueDate } = item
      return [{ id, title, done, dueDate: isDateKey(dueDate) ? dueDate : '' }]
    })
  } catch {
    return []
  }
}

function groupByDate(tasks: Task[]) {
  const groups = new Map<string, Task[]>()
  for (const task of tasks) {
    const group = groups.get(task.dueDate)
    if (group) group.push(task)
    else groups.set(task.dueDate, [task])
  }
  return [...groups].sort(([left], [right]) => (left || 'undated').localeCompare(right || 'undated'))
}

export function TodoList() {
  const dialog = useRef<HTMLDialogElement>(null)
  const input = useRef<HTMLInputElement>(null)
  const [tasks, setTasks] = useState(readTasks)
  const [title, setTitle] = useState('')
  const [dueDate, setDueDate] = useState(() => localDateKey(new Date()))
  const [editing, setEditing] = useState<string | null>(null)
  const [filter, setFilter] = useState<(typeof filters)[number]>('All')
  const [saveError, setSaveError] = useState(false)
  const [today, setToday] = useState(() => localDateKey(new Date()))
  const nextDay = new Date(`${today}T12:00:00`)
  nextDay.setDate(nextDay.getDate() + 1)
  const tomorrow = localDateKey(nextDay)
  const remaining = tasks.filter((task) => !task.done).length
  const counts = { All: tasks.length, Open: remaining, Completed: tasks.length - remaining }
  const groups = groupByDate(tasks.filter((task) => filter === 'All' || task.done === (filter === 'Completed')))

  function save(next: Task[]) {
    try {
      localStorage.setItem(storageKey, JSON.stringify(next))
    } catch {
      setSaveError(true)
      return false
    }
    setTasks(next)
    setSaveError(false)
    return true
  }

  function resetEditor() {
    setTitle('')
    setDueDate(today)
    setEditing(null)
  }

  function openPlanner() {
    const localToday = localDateKey(new Date())
    setToday(localToday)
    if (!title && !editing && dueDate === today) setDueDate(localToday)
    dialog.current?.showModal()
    input.current?.focus()
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const value = title.trim()
    if (!value) return

    const date = isDateKey(dueDate) ? dueDate : ''
    const next = editing === null
      ? [{ id: crypto.randomUUID(), title: value, dueDate: date, done: false }, ...tasks]
      : tasks.map((task) => task.id === editing ? { ...task, title: value, dueDate: date } : task)
    if (save(next)) {
      if (!editing && filter === 'Completed') setFilter('All')
      resetEditor()
    }
    input.current?.focus()
  }

  function edit(task: Task) {
    setEditing(task.id)
    setTitle(task.title)
    setDueDate(task.dueDate)
    input.current?.focus()
  }

  function remove(id: string) {
    if (save(tasks.filter((task) => task.id !== id))) {
      if (id === editing) resetEditor()
      input.current?.focus()
    }
  }

  return (
    <>
      <button type="button" aria-haspopup="dialog" onClick={openPlanner}>
        <ListTodo aria-hidden="true" /> To-do list
        {tasks.length > 0 && <span className="jr-todo-count">{remaining} open</span>}
      </button>
      <AppDialog dialog={dialog} title="To-do list" className="jr-todo-dialog" tone="sky">
        <div className="jr-todo-planner">
          <section className="jr-todo-editor" aria-labelledby="jr-todo-editor-title">
            <h3 id="jr-todo-editor-title">{editing ? 'Edit task' : 'New task'}</h3>
            <form className="jr-todo-form" onSubmit={submit}>
              <label>
                <span>Task</span>
                <input
                  ref={input}
                  aria-label={editing ? 'Edit task title' : 'New task'}
                  autoComplete="off"
                  placeholder="Add a task…"
                  value={title}
                  maxLength={200}
                  onChange={(event) => setTitle(event.target.value)}
                />
              </label>
              <label>
                <span>Due date</span>
                <input type="date" value={dueDate} max="9999-12-31" onChange={(event) => setDueDate(event.target.value)} />
              </label>
              <div className="jr-todo-date-options" role="group" aria-label="Quick dates">
                <button type="button" aria-pressed={dueDate === today} onClick={() => setDueDate(today)}>Today</button>
                <button type="button" aria-pressed={dueDate === tomorrow} onClick={() => setDueDate(tomorrow)}>Tomorrow</button>
                <button type="button" aria-pressed={!dueDate} onClick={() => setDueDate('')}>No date</button>
              </div>
              <div className="jr-todo-form-actions">
                <button type="submit" disabled={!title.trim()}>
                  {!editing && <Plus aria-hidden="true" />} {editing ? 'Save task' : 'Add task'}
                </button>
                {editing && <button type="button" onClick={() => {
                  resetEditor()
                  input.current?.focus()
                }}>Cancel</button>}
              </div>
              {saveError && <p className="jr-workspace-note" role="alert">Couldn’t save your changes. Try again.</p>}
            </form>
          </section>

          <section className="jr-todo-schedule" aria-labelledby="jr-todo-schedule-title">
            <header className="jr-todo-schedule-header">
              <h3 id="jr-todo-schedule-title">Tasks</h3>
              <div className="jr-todo-filters" role="group" aria-label="Filter tasks">
                {filters.map((name) => (
                  <button type="button" key={name} aria-pressed={filter === name} onClick={() => setFilter(name)}>
                    {name} <span>{counts[name]}</span>
                  </button>
                ))}
              </div>
            </header>
            <div className="jr-todo-groups">
              {groups.length === 0 && (
                <p className="jr-todo-empty">{filter === 'All' ? 'No tasks yet.' : `No ${filter.toLowerCase()} tasks.`}</p>
              )}
              {groups.map(([key, group]) => {
                const date = key ? new Date(`${key}T12:00:00`) : null
                const dayId = `jr-todo-day-${key || 'undated'}`
                const dateId = dayId + '-date'
                const context = key === today ? 'Today'
                  : key === tomorrow ? 'Tomorrow'
                    : key && key < today && group.some((task) => !task.done) ? 'Overdue' : ''
                return (
                  <section className="jr-todo-day" key={key} aria-labelledby={date ? `${dayId} ${dateId}` : dayId}>
                    <header className="jr-todo-day-header">
                      <CalendarDays aria-hidden="true" />
                      <h4 id={dayId}>{date ? weekday.format(date) : 'No date'}</h4>
                      {date && <time id={dateId} dateTime={key}>{shortDate.format(date)}</time>}
                      {context && <span className="jr-todo-day-context" data-overdue={context === 'Overdue'}>{context}</span>}
                    </header>
                    <ul className="jr-todo-rows">
                      {group.map((task) => (
                        <li key={task.id}>
                          <label className="jr-todo-task">
                            <input type="checkbox" checked={task.done} onChange={(event) => {
                              const done = event.target.checked
                              save(tasks.map((item) => item.id === task.id ? { ...item, done } : item))
                            }} />
                            <span>{task.title}</span>
                          </label>
                          <button type="button" className="jr-workspace-icon" aria-label={`Edit ${task.title}`} title="Edit task" onClick={() => edit(task)}>
                            <Pencil aria-hidden="true" />
                          </button>
                          <button type="button" className="jr-workspace-icon" aria-label={`Delete ${task.title}`} title="Delete task" onClick={() => remove(task.id)}>
                            <Trash2 aria-hidden="true" />
                          </button>
                        </li>
                      ))}
                    </ul>
                  </section>
                )
              })}
            </div>
          </section>
        </div>
      </AppDialog>
    </>
  )
}
