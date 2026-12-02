import './SessionLoading.css';

function SessionLoading({ label = 'Checking your session…' }) {
  return (
    <div className="cm-session-loading" role="status" aria-live="polite">
      <span className="cm-session-loading__spinner" aria-hidden="true" />
      <p>{label}</p>
    </div>
  );
}

export default SessionLoading;
