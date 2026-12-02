const TONES = { default: '', teal: 'pv-badge--teal', gold: 'pv-badge--gold', red: 'pv-badge--red', green: 'pv-badge--green' }

export default function Badge({ tone = 'default', className = '', children }) {
  return <span className={['pv-badge', TONES[tone], className].filter(Boolean).join(' ')}>{children}</span>
}
