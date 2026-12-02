import Button from './Button';
import './PagePlaceholder.css';

function PagePlaceholder({ title, description, note = 'This module is coming soon.' }) {
  return (
    <section className="cm-placeholder">
      <div className="cm-container cm-placeholder__inner">
        <span className="cm-eyebrow">ProductVerse</span>
        <h1 className="cm-placeholder__title">{title}</h1>
        <p className="cm-placeholder__description">{description}</p>
        <p className="cm-placeholder__note">{note}</p>
        <div className="cm-placeholder__actions">
          <Button to="/" variant="outline">
            Back to Home
          </Button>
        </div>
      </div>
    </section>
  );
}

export default PagePlaceholder;
