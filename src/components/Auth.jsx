import { useEffect, useRef, useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { ChevronDown, EyeOff, LayoutGrid, Lock, LogIn, LogOut, ShieldCheck, UserRound } from 'lucide-react'
import clsx from 'clsx'
import { useAuth, LOGIN_REQUIRED, ROLE_LABEL, canSee, homeFor, isStaff, useViewer } from '../auth'

const initials = (n = '') => n.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase()

// Wraps a route. Visitors who aren't signed in go to the sign-in page; signed-in people without access see a short explanation.
export function Guard({ group, staff = false, children }) {
  const user = useAuth((s) => s.user)
  const loc = useLocation()
  if (canSee(group, user, { staffToo: staff })) return children
  if (!user) return <Navigate to={`/login?next=${encodeURIComponent(loc.pathname + loc.search)}`} replace />
  return <NoAccess />
}

function NoAccess() {
  const user = useAuth((s) => s.user)
  const signOut = useAuth((s) => s.signOut)
  const nav = useNavigate()
  const loc = useLocation()
  const staff = isStaff(user)
  return (
    <div className="mx-auto max-w-lg py-16 text-center">
      <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-gold-light text-brown"><Lock className="h-7 w-7" /></span>
      <h1 className="mt-5 font-display text-2xl font-semibold">{staff ? 'This view is for clients' : 'This view is for the firm team'}</h1>
      <p className="mt-2 text-slate">You're signed in as <b className="text-ink">{user.name}</b>{staff ? `, ${user.title || 'a firm team member'}. Your own work is in your workspace.` : ', a client account. Everything about your own file is in your portal.'}</p>
      <div className="mt-6 flex flex-wrap justify-center gap-2">
        <Link to={homeFor(user)} className="btn btn-primary"><LayoutGrid className="h-4 w-4" />{staff ? 'Go to my workspace' : 'Go to my portal'}</Link>
        <button className="btn btn-outline" onClick={() => { signOut(); nav(`/login?next=${encodeURIComponent(loc.pathname)}`) }}><LogOut className="h-4 w-4" />{staff ? 'Switch account' : 'Sign in with a firm account'}</button>
      </div>
    </div>
  )
}

// The sign-in button or the signed-in person's menu, for the top bar.
export function AccountMenu() {
  const user = useAuth((s) => s.user)
  const signOut = useAuth((s) => s.signOut)
  const nav = useNavigate()
  const loc = useLocation()
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  useEffect(() => {
    if (!open) return
    const out = (e) => !ref.current?.contains(e.target) && setOpen(false)
    const esc = (e) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('mousedown', out); document.addEventListener('keydown', esc)
    return () => { document.removeEventListener('mousedown', out); document.removeEventListener('keydown', esc) }
  }, [open])
  useEffect(() => setOpen(false), [loc.pathname])
  if (!LOGIN_REQUIRED) return null
  if (!user) {
    return (
      <Link to={loc.pathname === '/' ? '/login' : `/login?next=${encodeURIComponent(loc.pathname + loc.search)}`} className="ml-1 inline-flex items-center gap-1.5 rounded-lg bg-white px-3 h-9 text-sm font-semibold text-ink shadow-sm hover:bg-white/90">
        <LogIn className="h-4 w-4" />Sign in
      </Link>
    )
  }
  const staff = isStaff(user)
  return (
    <div className="relative ml-1" ref={ref}>
      <button onClick={() => setOpen(!open)} aria-expanded={open} aria-haspopup="menu" aria-label={`Account: ${user.name}`} className={clsx('flex items-center gap-2 rounded-xl py-1 pl-1 pr-2 h-10 hover:bg-white/10', open && 'bg-white/10')}>
        <span className="grid h-8 w-8 place-items-center rounded-lg bg-[#C9974F] text-xs font-bold text-[#2B1D14]">{initials(user.name)}</span>
        <span className="hidden min-w-0 text-left leading-tight xl:block"><span className="block max-w-[150px] truncate text-sm font-semibold">{user.name}</span><span className="block text-[11px] text-white/60">{ROLE_LABEL[user.role]}</span></span>
        <ChevronDown className={clsx('h-4 w-4 text-white/60 transition-transform', open && 'rotate-180')} />
      </button>
      {open && (
        <div role="menu" className="fixed inset-x-3 top-[60px] sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:mt-2 sm:w-72 z-50 overflow-hidden rounded-xl border border-line bg-white text-ink shadow-float animate-[selpop_.16s_cubic-bezier(.2,.7,.2,1)]">
          <div className="flex items-center gap-3 border-b border-line px-4 py-3.5">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-bar text-sm font-bold text-white">{initials(user.name)}</span>
            <span className="min-w-0"><span className="block truncate font-semibold">{user.name}</span><span className="block truncate text-xs text-slate">{user.email}</span></span>
          </div>
          <div className="px-4 py-3 text-sm">
            <span className={clsx('inline-flex items-center gap-1.5 rounded-md px-2 h-6 text-xs font-semibold', staff ? 'bg-ink text-white' : 'bg-gold-light text-brown')}>{staff ? <ShieldCheck className="h-3.5 w-3.5" /> : <UserRound className="h-3.5 w-3.5" />}{ROLE_LABEL[user.role]}</span>
            <p className="mt-2 text-slate leading-snug">{user.role === 'admin' ? 'Every view and every record in the firm.' : staff ? `${user.title}. You see your own clients and work only.` : 'You can open the public pages and your own client file.'}</p>
          </div>
          <div className="border-t border-line p-1.5">
            {!staff && <Link role="menuitem" to={homeFor(user)} className="flex items-center gap-2.5 rounded-lg px-3 h-10 text-sm hover:bg-mist"><LayoutGrid className="h-4 w-4 text-slate" />My portal</Link>}
            <button role="menuitem" onClick={() => { signOut(); nav('/login') }} className="flex w-full items-center gap-2.5 rounded-lg px-3 h-10 text-sm font-medium text-bad hover:bg-bad/[0.06]"><LogOut className="h-4 w-4" />Sign out</button>
          </div>
        </div>
      )}
    </div>
  )
}

// A slim note on firm pages so a staff member knows they're seeing their own records only.
export function ScopeNote() {
  const { all, user } = useViewer()
  const loc = useLocation()
  if (all || !user || ['/', '/login'].includes(loc.pathname)) return null
  return (
    <p className="mb-4 flex items-center gap-2 rounded-xl border border-line bg-white px-3.5 py-2 text-sm text-slate">
      <EyeOff className="h-4 w-4 shrink-0 text-brown" /><span>Showing only the leads assigned to you. The firm administrator sees the whole firm.</span>
    </p>
  )
}
