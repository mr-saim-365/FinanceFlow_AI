import { useEffect, useRef, useState } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { MessageSquareText, Home, ShieldCheck, CalendarClock, KanbanSquare, Workflow, BarChart3, Bell, RotateCcw, Clock, FlaskConical } from 'lucide-react'
import clsx from 'clsx'
import { Logo, Toasts, Modal } from './ui'
import { AccountMenu, ScopeNote } from './Auth'
import { useAuth, canSee, navVisible, isAdmin, LOGIN_REQUIRED } from '../auth'
import { useFF } from '../store'
import { ago } from '../lib/format'
import { useScopedFF } from '../scope'

export const VIEWS = [
  { to: '/', label: 'AI Chat Widget', short: 'AI Chat', icon: MessageSquareText, group: 'Visitor' },
  { to: '/mortgage', label: 'Mortgage Flow', short: 'Mortgage', icon: Home, group: 'Visitor' },
  { to: '/insurance', label: 'Insurance Flow', short: 'Insurance', icon: ShieldCheck, group: 'Visitor' },
  { to: '/booking', label: 'Appointment Booking', short: 'Booking', icon: CalendarClock, group: 'Visitor' },
  { to: '/crm', label: 'CRM Pipeline', short: 'CRM', icon: KanbanSquare, group: 'Team' },
  { to: '/automation', label: 'Automation Flows', short: 'Automation', icon: Workflow, group: 'Team' },
  { to: '/analytics', label: 'Analytics', short: 'Analytics', icon: BarChart3, group: 'Team' },
]

export default function Shell() {
  const tick = useFF((s) => s.tick)
  const loc = useLocation()
  useEffect(() => { tick(); const t = setInterval(tick, 15000); return () => clearInterval(t) }, [tick])
  useEffect(() => { window.scrollTo(0, 0) }, [loc.pathname])
  return (
    <div className="min-h-screen flex flex-col">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[100] btn btn-primary">Skip to content</a>
      <TopBar />
      <main id="main" className="flex-1 mx-auto w-full max-w-[1400px] px-4 sm:px-6 lg:px-8 py-6"><ScopeNote /><Outlet /></main>
      <footer className="border-t border-line bg-white">
        <div className="mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-8 py-4 flex flex-col sm:flex-row gap-1 justify-between text-xs text-slate">
          <p><span className="font-semibold text-ink">Concept Demonstration: Sample Data Only.</span> All people, firms and figures are fictional. Nothing here is financial advice, a rate or premium quote, or an approval.</p>
          <p>FinanceFlow AI™ by Pen Technologies</p>
        </div>
      </footer>
      <Toasts />
    </div>
  )
}

function TopBar() {
  const s = useScopedFF()
  const user = useAuth((a) => a.user)
  const team = canSee('Team', user)
  const nav = useNavigate()
  const [bell, setBell] = useState(false)
  const [reset, setReset] = useState(false)
  const ref = useRef(null)
  useEffect(() => { const h = (e) => !ref.current?.contains(e.target) && setBell(false); document.addEventListener('mousedown', h); return () => document.removeEventListener('mousedown', h) }, [])
  const unread = s.notifications.filter((n) => !n.read).length
  const days = s.clockOffset / 864e5
  return (
    <header className="sticky top-0 z-50 bg-bar text-white shadow-[0_1px_0_rgb(255_255_255/0.06)]">
      <div className="mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-8">
        <div className="flex h-14 items-center gap-3">
          <Logo light />
          <span className="hidden md:inline-flex items-center gap-1.5 rounded-full border border-gold/50 bg-gold/10 px-2.5 h-7 text-xs font-semibold text-gold-light"><FlaskConical className="h-3.5 w-3.5" />Concept Demonstration: Sample Data Only</span>
          <div className="ml-auto flex items-center gap-1">
            {team && s.clockOffset > 0 && <button onClick={() => { s.resetClock(); s.toast('Demo clock back to real time.') }} className="hidden sm:inline-flex items-center gap-1.5 rounded-lg px-2.5 h-8 text-xs font-semibold bg-white/10 hover:bg-white/15" title="The automation clock is ahead of real time. Click to go back."><Clock className="h-3.5 w-3.5" />Demo clock +{days >= 1 ? `${+days.toFixed(1)} d` : `${s.clockOffset / 36e5} h`}</button>}
            {team && <div className="relative" ref={ref}>
              <button onClick={() => setBell(!bell)} className="relative grid h-9 w-9 place-items-center rounded-lg hover:bg-white/10" aria-label={`Notifications, ${unread} unread`} aria-expanded={bell}>
                <Bell className="h-5 w-5" />{unread > 0 && <span className="num absolute right-0.5 top-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-gold px-1 text-[10px] font-bold text-ink">{unread}</span>}
              </button>
              {bell && (
                <div className="fixed inset-x-3 top-[60px] sm:absolute sm:inset-x-auto sm:top-full sm:right-0 sm:mt-2 sm:w-[380px] rounded-xl border border-line bg-white text-ink shadow-float z-50">
                  <div className="flex items-center justify-between px-4 py-3 border-b border-line"><p className="font-semibold">Team notifications</p><button onClick={() => s.markRead('all')} className="text-sm text-slate hover:text-ink">Mark all read</button></div>
                  <ul className="max-h-96 overflow-y-auto">
                    {s.notifications.length === 0 && <li className="px-4 py-6 text-center text-slate">No notifications.</li>}
                    {s.notifications.slice(0, 20).map((n) => <li key={n.id}><button onClick={() => { s.markRead(n.id); setBell(false); n.link && nav(n.link) }} className={clsx('w-full text-left px-4 py-3 hover:bg-mist flex gap-3', !n.read && 'bg-gold/8')}><span className={clsx('mt-1.5 h-2 w-2 rounded-full shrink-0', n.read ? 'bg-transparent' : 'bg-gold')} /><span><span className="block text-[15px] leading-snug">{n.text}</span><span className="text-xs text-slate">{ago(n.at, s.now())}</span></span></button></li>)}
                  </ul>
                </div>
              )}
            </div>}
            {(!LOGIN_REQUIRED || isAdmin(user)) && <button onClick={() => setReset(true)} className="inline-flex items-center gap-1.5 rounded-lg px-2.5 h-9 text-sm font-semibold hover:bg-white/10" title="Restore the clean sample data"><RotateCcw className="h-4 w-4" /><span className="hidden sm:inline">Reset demo</span></button>}
            <AccountMenu />
          </div>
        </div>
        <nav className="flex items-center gap-1 overflow-x-auto no-scrollbar -mx-1 pb-2" aria-label="Switch view">
          {['Visitor', 'Team'].filter((g) => VIEWS.some((v) => v.group === g && navVisible(v, user))).map((g, gi) => (
            <div key={g} className="flex items-center gap-1 shrink-0">
              {gi > 0 && <span className="mx-1.5 h-6 w-px bg-white/15" aria-hidden />}
              <span className="px-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-white/45">{g === 'Visitor' ? 'Visitor views' : 'Team views'}</span>
              {VIEWS.filter((v) => v.group === g && navVisible(v, user)).map(({ to, label, short, icon: I }) => (
                <NavLink key={to} to={to} end={to === '/'} className={({ isActive }) => clsx('flex items-center gap-1.5 rounded-lg px-3 h-9 text-sm font-medium whitespace-nowrap transition-colors', isActive ? 'bg-page text-ink' : 'text-white/75 hover:text-white hover:bg-white/10')}>
                  <I className="h-4 w-4" /><span className="hidden lg:inline">{label}</span><span className="lg:hidden">{short}</span>
                </NavLink>
              ))}
            </div>
          ))}
        </nav>
        <p className="md:hidden -mt-1 pb-2 text-[11px] text-gold-light">Concept Demonstration: Sample Data Only</p>
      </div>
      <Modal open={reset} onClose={() => setReset(false)} title="Reset the demo?">
        <p className="text-[15px]">This restores the clean sample dataset: 64 sample leads, bookings and message history. Anything added during testing is removed, and the demo clock goes back to real time.</p>
        <div className="mt-5 flex gap-2"><button className="btn btn-outline flex-1" onClick={() => setReset(false)}>Cancel</button><button className="btn btn-primary flex-1" onClick={() => { s.resetDemo(); setReset(false); nav('/') }}>Reset demo data</button></div>
      </Modal>
    </header>
  )
}
