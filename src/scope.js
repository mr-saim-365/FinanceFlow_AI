import { useMemo } from 'react'
import { useFF } from './store'
import { useViewer } from './auth'

/*
  Data isolation for the team views. The firm administrator (and the demo with login off) sees every record.
  An advisor sees only the leads assigned to them, and the bookings, messages, workflow runs and
  notifications that belong to those leads. Store actions still run against the full data.
*/
const leadOf = (link) => /lead=([\w-]+)/.exec(link || '')?.[1]
export function scopeFF(s, me) {
  const leads = s.leads.filter((l) => l.assignedTo === me)
  const ids = new Set(leads.map((l) => l.id))
  return {
    ...s,
    leads,
    bookings: s.bookings.filter((b) => b.advisorId === me || ids.has(b.leadId)),
    messages: s.messages.filter((m) => ids.has(m.leadId)),
    runs: s.runs.filter((r) => ids.has(r.leadId)),
    notifications: s.notifications.filter((n) => ids.has(leadOf(n.link))),
  }
}
export function useScopedFF() {
  const s = useFF()
  const { all, me } = useViewer()
  return useMemo(() => (all ? s : scopeFF(s, me)), [s, all, me])
}
