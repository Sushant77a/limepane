import { useState } from 'react'
import { isDateKey } from './localDate'

const storageKey = 'jarvis.todo-list'

export type Task = { id: string; title: string; done: boolean; dueDate: string }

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

export function useTodoTasks() {
  const [tasks, setTasks] = useState(readTasks)
  const [saveError, setSaveError] = useState(false)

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

  function setDone(id: string, done: boolean) {
    return save(tasks.map((task) => task.id === id ? { ...task, done } : task))
  }

  return { tasks, save, saveError, setDone }
}
