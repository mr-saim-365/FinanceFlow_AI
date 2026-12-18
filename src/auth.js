import { create } from 'zustand'
import { ACCOUNTS } from './data/accounts'
import { sha256 } from './lib/sha256'

/*
  Demo sign-in. Switch it on with VITE_REQUIRE_LOGIN=true (see .env.example).
  Unset, it is on in `npm run dev` and off in builds. Off, the app opens straight to the role switcher, as the Team 4 spec requires.
  This is client-side only, for the concept demo: a real deployment needs server-side authentication.
*/
const FLAG = String(import.meta.env.VITE_REQUIRE_LOGIN ?? '').trim().toLowerCase()
// Unset: on while developing (npm run dev), off in builds (npm run build, Vercel).
export const LOGIN_REQUIRED = FLAG ? FLAG === 'true' : !!import.meta.env.DEV

const KEY = 'financeflow-ai-session'
const HOURS = 36e5
const TTL = { session: 12 * HOURS, remember: 30 * 24 * HOURS }
const MAX_TRIES = 5
const LOCK_MS = 30_000
export const ROLE_LABEL = { admin: 'Firm administrator', staff: 'Firm team', client: 'Client' }

const safe = (fn) => { try { return fn() } catch { return null } }
function readSession() {
  for (const store of [localStorage, sessionStorage]) {
    const raw = safe(() => store.getItem(KEY))
    if (!raw) continue
    const s = safe(() => JSON.parse(raw))
    if (s?.user && s.expires > Date.now()) return s.user
    safe(() => store.removeItem(KEY))
  }
  return null
}
function clearSession() { safe(() => localStorage.removeItem(KEY)); safe(() => sessionStorage.removeItem(KEY)) }

export const useAuth = create((set, get) => ({
  user: LOGIN_REQUIRED ? readSession() : null,
  fails: 0,
  lockedUntil: 0,
  // resolve(account) returns the record id the account belongs to (client file or matter), or null.
  signIn: (email, password, remember, resolve) => {
    const now = Date.now()
    if (get().lockedUntil > now) return { error: 'locked' }
    const e = email.trim().toLowerCase()
    const acc = ACCOUNTS.find((a) => a.email === e)
    if (!acc || acc.hash !== sha256(`${e}|${password}`)) {
      const fails = get().fails + 1
      set(fails >= MAX_TRIES ? { fails: 0, lockedUntil: now + LOCK_MS } : { fails })
      return { error: fails >= MAX_TRIES ? 'locked' : 'invalid', left: MAX_TRIES - fails }
    }
    let ref = acc.ref
    if (acc.role === 'client') {
      ref = resolve?.(acc) ?? null
      if (!ref) return { error: 'nofile' }
    }
    const user = { email: acc.email, name: acc.name, title: acc.title, role: acc.role, ref, at: now }
    clearSession()
    safe(() => (remember ? localStorage : sessionStorage).setItem(KEY, JSON.stringify({ user, expires: now + (remember ? TTL.remember : TTL.session) })))
    set({ user, fails: 0, lockedUntil: 0 })
    return { user }
  },
  signOut: () => { clearSession(); set({ user: null }) },
}))

// Keep other open tabs in step when someone signs in or out.
if (LOGIN_REQUIRED && typeof window !== 'undefined') {
  window.addEventListener('storage', (e) => { if (e.key === KEY || e.key === null) useAuth.setState({ user: readSession() }) })
}

export const isStaff = (u) => u?.role === 'staff' || u?.role === 'admin'
export const isAdmin = (u) => u?.role === 'admin'
const PUBLIC = (g) => g === 'Public' || g === 'Visitor'
/*
  Which view groups each role opens (login on). Login off: everything, as the spec's role switcher.
  Visitors: public pages. Clients: public pages and their own client views.
  Firm team (advisors, accountants, attorneys): the firm views only, scoped to their own records.
  Firm administrator: every view and every record.
*/
export function canSee(group, user, { staffToo = false } = {}) {
  if (!LOGIN_REQUIRED) return true
  if (!user) return PUBLIC(group)
  if (user.role === 'admin') return true
  if (user.role === 'client') return PUBLIC(group) || group === 'Client'
  return group === 'Team' || (staffToo && group === 'Client')
}
// Nav entry for a view. `open` views (public booking) also show for visitors and clients; `staff` views also show for the firm team.
export const navVisible = (v, user) => canSee(v.group, user, { staffToo: !!v.staff }) || (!!v.open && !isStaff(user))
// The signed-in client's own record id, or null for staff, visitors and login-off mode.
export const clientRef = (user) => (LOGIN_REQUIRED && user?.role === 'client' ? user.ref : null)
// For firm views: all = sees every record (administrator, or login off); me = the staff member's own id otherwise.
export function useViewer() {
  const user = useAuth((a) => a.user)
  const all = !LOGIN_REQUIRED || !user || user.role !== 'staff'
  return { user, all, me: all ? null : user.ref }
}
export const homeFor = (user) => (isStaff(user) ? '/crm' : '/crm')
