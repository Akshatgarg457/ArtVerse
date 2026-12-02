import { useEffect, useId, useRef } from 'react';
import './Dialog.css';

function Dialog({ title, eyebrow, onClose, children, className = '' }) {
  const dialogRef = useRef(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return undefined;

    const opener = document.activeElement;
    const previousOverflow = document.body.style.overflow;

    if (!dialog.open) {
      dialog.showModal();
    }
    document.body.style.overflow = 'hidden';

    return () => {
      document.body.style.overflow = previousOverflow;
      if (dialog.open) {
        dialog.close();
      }
      if (opener instanceof HTMLElement && opener.isConnected) {
        opener.focus();
      }
    };
  }, []);

  return (
    <dialog
      ref={dialogRef}
      className={`cm-dialog ${className}`.trim()}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div className="cm-dialog__frame">
        <header className="cm-dialog__header">
          <div className="cm-dialog__heading">
            {eyebrow && <span className="cm-dialog__eyebrow">{eyebrow}</span>}
            <h2 className="cm-dialog__title" id={titleId}>
              {title}
            </h2>
          </div>
          <button
            type="button"
            className="cm-dialog__close"
            onClick={onClose}
            aria-label="Close dialog"
          >
            <svg
              viewBox="0 0 24 24"
              width="20"
              height="20"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              aria-hidden="true"
            >
              <path d="m6 6 12 12M18 6 6 18" strokeLinecap="round" />
            </svg>
          </button>
        </header>
        <div className="cm-dialog__body">{children}</div>
      </div>
    </dialog>
  );
}

export default Dialog;
