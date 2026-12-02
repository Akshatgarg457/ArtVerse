import './SectionHeading.css';

function SectionHeading({ eyebrow, title, subtitle, align = 'center' }) {
  return (
    <div className={`cm-section-head${align === 'start' ? ' cm-section-head--start' : ''}`}>
      {eyebrow && <span className="cm-eyebrow">{eyebrow}</span>}
      <h2 className="cm-section-title">{title}</h2>
      {subtitle && <p className="cm-section-subtitle">{subtitle}</p>}
    </div>
  );
}

export default SectionHeading;
