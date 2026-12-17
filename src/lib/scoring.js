// Lead scoring (Module 4C.1). Plain, explainable rules: timeline urgency plus completeness of answers.
const TIMELINE_POINTS = { 'As soon as possible': 50, 'Within 30 days': 42, '1 to 3 months': 30, '3 to 6 months': 15, '6+ months': 5, 'Just researching': 0 }
const URGENCY_WORDS = { 'As soon as possible': 'wants to move as soon as possible', 'Within 30 days': 'wants to move within 30 days', '1 to 3 months': 'is planning 1 to 3 months out', '3 to 6 months': 'is planning 3 to 6 months out', '6+ months': 'is more than 6 months away', 'Just researching': 'is still researching' }

export function scoreLead(l) {
  const parts = []
  let pts = TIMELINE_POINTS[l.timeline] ?? 5
  const have = {
    goal: !!l.subtype, budget: !!l.budget, location: !!l.location, name: !!l.name,
    email: !!l.email, phone: !!l.phone,
  }
  pts += (have.goal ? 6 : 0) + (have.budget ? 8 : 0) + (have.location ? 6 : 0) + (have.name ? 5 : 0) + (have.email ? 10 : 0) + (have.phone ? 8 : 0) + (l.consent?.email || l.consent?.sms ? 7 : 0)
  pts = Math.min(100, pts)
  const label = pts >= 80 ? 'Hot' : pts >= 55 ? 'Warm' : 'Cold'
  const missing = Object.entries({ goal: 'goal', budget: l.category === 'Insurance' ? 'coverage needs' : 'budget', location: 'location', email: 'email', phone: 'phone' }).filter(([k]) => !have[k]).map(([, v]) => v)
  parts.push(`${URGENCY_WORDS[l.timeline] || 'gave no timeline'}`)
  parts.push(missing.length === 0 ? 'answered every question with full contact details' : missing.length <= 2 ? `answered most questions (missing ${missing.join(' and ')})` : `left several answers blank (${missing.slice(0, 3).join(', ')})`)
  const reason = `${label}: ${l.name ? l.name.split(' ')[0] : 'This lead'} ${parts.join(' and ')}.`
  return { score: label, points: pts, reason }
}
