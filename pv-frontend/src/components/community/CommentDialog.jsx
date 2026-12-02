import { useEffect, useRef, useState } from 'react';
import Button from '../common/Button';
import Dialog from '../common/Dialog';
import {
  addDesignComment,
  deleteDesignComment,
  fetchDesignComments,
  updateDesignComment,
} from '../../services/community';
import { getApiErrorMessage, getApiFieldErrors } from '../../utils/apiError';
import { formatDesignDate } from '../../utils/designData';
import './CommunityDialog.css';

const COMMENT_MAX_LENGTH = 1000;

function CommentsSkeleton() {
  return (
    <div className="cm-comments__skeleton" role="status" aria-live="polite">
      <span className="cm-sr-only">Loading comments…</span>
      {[0, 1, 2].map((item) => (
        <div className="cm-comments__skeleton-row" key={item} aria-hidden="true">
          <span className="cm-skeleton cm-comments__skeleton-meta" />
          <span className="cm-skeleton cm-comments__skeleton-line" />
          <span className="cm-skeleton cm-comments__skeleton-line cm-comments__skeleton-line--short" />
        </div>
      ))}
    </div>
  );
}

function CommentItem({ designId, comment, isOwn, onUpdated, onDeleted, onUnauthorized }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(comment.content);
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);
  const pendingRef = useRef(false);
  const editRef = useRef(null);

  useEffect(() => {
    if (editing) {
      editRef.current?.focus();
    }
  }, [editing]);

  const createdAt = formatDesignDate(comment.createdAt);
  const updatedAt = formatDesignDate(comment.updatedAt);
  const wasEdited =
    Boolean(comment.updatedAt && comment.createdAt) &&
    new Date(comment.updatedAt).getTime() - new Date(comment.createdAt).getTime() > 1000;

  const startEditing = () => {
    setDraft(comment.content);
    setError('');
    setEditing(true);
  };

  const cancelEditing = () => {
    setEditing(false);
    setError('');
  };

  const handleSave = async (event) => {
    event.preventDefault();
    const content = draft.trim();

    if (!content) {
      setError('Comment content is required.');
      return;
    }
    if (content.length > COMMENT_MAX_LENGTH) {
      setError(`Comment content cannot exceed ${COMMENT_MAX_LENGTH} characters.`);
      return;
    }
    if (pendingRef.current) return;

    pendingRef.current = true;
    setPending(true);
    setError('');

    try {
      const updated = await updateDesignComment(designId, comment.id, content);
      onUpdated(updated);
      setEditing(false);
    } catch (saveError) {
      if (saveError.response?.status === 401) {
        onUnauthorized();
        return;
      }
      const fieldErrors = getApiFieldErrors(saveError, ['content']);
      setError(fieldErrors.content || getApiErrorMessage(saveError));
    } finally {
      pendingRef.current = false;
      setPending(false);
    }
  };

  const handleDelete = async () => {
    if (pendingRef.current) return;
    if (!window.confirm('Delete this comment? This cannot be undone.')) return;

    pendingRef.current = true;
    setPending(true);
    setError('');

    try {
      await deleteDesignComment(designId, comment.id);
      onDeleted(comment.id);
    } catch (deleteError) {
      if (deleteError.response?.status === 401) {
        onUnauthorized();
        return;
      }
      if (deleteError.response?.status === 404) {
        onDeleted(comment.id, 'This comment was already removed.');
        return;
      }
      setError(getApiErrorMessage(deleteError));
    } finally {
      pendingRef.current = false;
      setPending(false);
    }
  };

  return (
    <li className="cm-comments__item">
      <div className="cm-comments__meta">
        <span className="cm-comments__author">
          {comment.username || 'Unknown creator'}
        </span>
        <span className="cm-comments__time">
          {createdAt || 'Just now'}
          {wasEdited && updatedAt ? ` · edited ${updatedAt}` : ''}
        </span>
      </div>

      {editing ? (
        <form className="cm-comments__edit" onSubmit={handleSave} noValidate>
          <label className="cm-sr-only" htmlFor={`comment-edit-${comment.id}`}>
            Edit comment
          </label>
          <textarea
            ref={editRef}
            id={`comment-edit-${comment.id}`}
            className={`cm-comments__textarea ${error ? 'is-invalid' : ''}`.trim()}
            value={draft}
            onChange={(event) => {
              setDraft(event.target.value);
              setError('');
            }}
            maxLength={COMMENT_MAX_LENGTH}
            rows={3}
            disabled={pending}
            aria-invalid={Boolean(error)}
            aria-describedby={error ? `comment-edit-error-${comment.id}` : undefined}
          />
          <div className="cm-comments__edit-actions">
            <span className="cm-comments__counter">
              {draft.length}/{COMMENT_MAX_LENGTH}
            </span>
            <Button type="submit" variant="primary" size="sm" disabled={pending}>
              {pending ? 'Saving…' : 'Save'}
            </Button>
            <Button variant="ghost" size="sm" onClick={cancelEditing} disabled={pending}>
              Cancel
            </Button>
          </div>
          {error && (
            <p className="cm-comments__error" id={`comment-edit-error-${comment.id}`} role="alert">
              {error}
            </p>
          )}
        </form>
      ) : (
        <>
          <p className="cm-comments__content">{comment.content}</p>
          {isOwn && (
            <div className="cm-comments__actions">
              <button
                type="button"
                className="cm-comments__text-button"
                onClick={startEditing}
                disabled={pending}
              >
                Edit
              </button>
              <button
                type="button"
                className="cm-comments__text-button is-danger"
                onClick={handleDelete}
                disabled={pending}
              >
                {pending ? 'Deleting…' : 'Delete'}
              </button>
            </div>
          )}
          {error && (
            <p className="cm-comments__error" role="alert">
              {error}
            </p>
          )}
        </>
      )}
    </li>
  );
}

function CommentDialog({ design, currentUserId, onClose, onUnauthorized }) {
  const [reloadKey, setReloadKey] = useState(0);
  const [state, setState] = useState({ key: null, comments: [], error: '' });
  const [draft, setDraft] = useState('');
  const [fieldError, setFieldError] = useState('');
  const [formError, setFormError] = useState('');
  const [notice, setNotice] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const submittingRef = useRef(false);

  const requestKey = reloadKey;

  useEffect(() => {
    const controller = new AbortController();

    fetchDesignComments(design.id, { signal: controller.signal })
      .then((data) => {
        if (controller.signal.aborted) return;
        setState({
          key: requestKey,
          comments: Array.isArray(data) ? data : [],
          error: '',
        });
      })
      .catch((error) => {
        if (controller.signal.aborted) return;
        if (error.response?.status === 401) {
          onUnauthorized();
          return;
        }
        setState({
          key: requestKey,
          comments: [],
          error: getApiErrorMessage(error),
        });
      });

    return () => controller.abort();
  }, [design.id, requestKey, onUnauthorized]);

  const isLoading = state.key !== requestKey;
  const commentsDisabled = isLoading || Boolean(state.error);

  const handleUpdated = (updated) => {
    setState((current) => ({
      ...current,
      comments: current.comments.map((comment) =>
        comment.id === updated.id ? updated : comment,
      ),
    }));
    setNotice('Comment updated.');
  };

  const handleDeleted = (commentId, message = 'Comment deleted.') => {
    setState((current) => ({
      ...current,
      comments: current.comments.filter((comment) => comment.id !== commentId),
    }));
    setNotice(message);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (isLoading || state.error || submittingRef.current) return;

    const content = draft.trim();
    if (!content) {
      setFieldError('Write a comment before posting.');
      return;
    }
    if (content.length > COMMENT_MAX_LENGTH) {
      setFieldError(`Comment content cannot exceed ${COMMENT_MAX_LENGTH} characters.`);
      return;
    }

    submittingRef.current = true;
    setSubmitting(true);
    setFieldError('');
    setFormError('');
    setNotice('');

    try {
      const created = await addDesignComment(design.id, content);
      setState((current) => ({
        ...current,
        comments: [...current.comments, created],
      }));
      setDraft('');
      setNotice('Comment posted.');
    } catch (error) {
      if (error.response?.status === 401) {
        onUnauthorized();
        return;
      }
      const apiFieldErrors = getApiFieldErrors(error, ['content']);
      if (apiFieldErrors.content) {
        setFieldError(apiFieldErrors.content);
      } else if (error.response?.status === 404) {
        setFormError('This design is no longer available in the community.');
      } else {
        setFormError(getApiErrorMessage(error));
      }
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  };

  const title =
    isLoading || state.error ? 'Comments' : `Comments (${state.comments.length})`;

  return (
    <Dialog title={title} eyebrow="Community" onClose={onClose}>
      <p className="cm-comments__context">
        On <strong>{design.name}</strong>
        {design.username ? ` by @${design.username}` : ''}
      </p>

      {isLoading ? (
        <CommentsSkeleton />
      ) : state.error ? (
        <div className="cm-comments__state" role="alert">
          <h3>We couldn&apos;t load the comments</h3>
          <p>{state.error}</p>
          <Button
            variant="primary"
            size="sm"
            onClick={() => setReloadKey((key) => key + 1)}
          >
            Try again
          </Button>
        </div>
      ) : state.comments.length === 0 ? (
        <p className="cm-comments__empty">
          No comments yet. Start the conversation about this design.
        </p>
      ) : (
        <ul className="cm-comments__list">
          {state.comments.map((comment) => (
            <CommentItem
              key={comment.id}
              designId={design.id}
              comment={comment}
              isOwn={comment.userId === currentUserId}
              onUpdated={handleUpdated}
              onDeleted={handleDeleted}
              onUnauthorized={onUnauthorized}
            />
          ))}
        </ul>
      )}

      <form className="cm-comments__form" onSubmit={handleSubmit} noValidate>
        <label className="cm-comments__label" htmlFor="community-comment-input">
          Add a comment
        </label>
        <textarea
          id="community-comment-input"
          className={`cm-comments__textarea ${fieldError ? 'is-invalid' : ''}`.trim()}
          value={draft}
          onChange={(event) => {
            setDraft(event.target.value);
            setFieldError('');
            setFormError('');
            setNotice('');
          }}
          maxLength={COMMENT_MAX_LENGTH}
          rows={3}
          placeholder="Share your feedback on this design…"
          disabled={submitting || commentsDisabled}
          aria-invalid={Boolean(fieldError)}
          aria-describedby={fieldError ? 'community-comment-error' : undefined}
        />
        <div className="cm-comments__form-footer">
          <span className="cm-comments__counter">
            {draft.length}/{COMMENT_MAX_LENGTH}
          </span>
          <Button
            type="submit"
            variant="primary"
            size="sm"
            disabled={submitting || commentsDisabled}
          >
            {submitting ? 'Posting…' : 'Post comment'}
          </Button>
        </div>
        {fieldError && (
          <p className="cm-comments__error" id="community-comment-error" role="alert">
            {fieldError}
          </p>
        )}
        {formError && (
          <p className="cm-comments__error" role="alert">
            {formError}
          </p>
        )}
        {notice && (
          <p className="cm-comments__notice" role="status">
            {notice}
          </p>
        )}
      </form>
    </Dialog>
  );
}

export default CommentDialog;
