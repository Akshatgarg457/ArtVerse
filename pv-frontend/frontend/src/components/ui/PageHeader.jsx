export default function PageHeader({ title, description, actions }) {
  return (
    <div className="pv-page-header">
      <div>
        <h1 className="pv-page-header__title">{title}</h1>
        {description && <p className="pv-muted pv-page-header__desc">{description}</p>}
      </div>
      {actions && <div className="pv-page-header__actions pv-row">{actions}</div>}
    </div>
  )
}
