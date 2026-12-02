export default function Tooltip({ text, children }) {
  return (
    <span className="pv-tooltip-wrap" title={text}>
      {children}
    </span>
  )
}
