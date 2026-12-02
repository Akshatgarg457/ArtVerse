export default function Spinner({ size = 20, label = 'Loading…' }) {
  return (
    <svg
      className="pv-spinner"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.5}
      strokeLinecap="round"
      aria-label={label}
      role="status"
    >
      <circle cx="12" cy="12" r="10" strokeOpacity={0.25} />
      <path d="M12 2 a10 10 0 0 1 10 10" />
    </svg>
  )
}
