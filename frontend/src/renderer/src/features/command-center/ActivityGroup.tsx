import { useId, type ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'

export function ActivityGroup({ title, icon: Icon, tone, children }: {
  title: string
  icon: LucideIcon
  tone: 'lime' | 'sky' | 'violet'
  children: ReactNode
}) {
  const id = useId()
  return (
    <section className="jr-activity-group" data-accent={tone} aria-labelledby={id}>
      <h3 id={id}><span><Icon aria-hidden="true" /></span>{title}</h3>
      {children}
    </section>
  )
}
