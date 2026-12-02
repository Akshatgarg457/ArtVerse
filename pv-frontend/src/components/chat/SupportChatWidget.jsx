import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { sendChatMessage } from '../../services/chatbot';
import { getApiErrorMessage } from '../../utils/apiError';
import './SupportChatWidget.css';

const MAX_LENGTH = 1000;

const WELCOME_MESSAGE =
  'Hi! I am the ProductVerse support assistant. Ask me about browsing the marketplace, ' +
  'customizing products, saving and publishing designs, community features, voting, your cart, ' +
  'checkout, or what the order and payment statuses mean. ' +
  'I cannot access your account, orders, or payments, and I answer one question at a time — ' +
  'I do not remember earlier messages.';

let nextMessageId = 1;

function ChatIcon() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z" />
    </svg>
  );
}

function CloseIcon() {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M18 6 6 18M6 6l12 12" />
    </svg>
  );
}

function SendIcon() {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="m22 2-7 20-4-9-9-4Z" />
      <path d="M22 2 11 13" />
    </svg>
  );
}

function TypingIndicator() {
  return (
    <div className="cm-support-chat__bubble cm-support-chat__bubble--assistant cm-support-chat__bubble--typing" aria-label="Assistant is typing">
      <span className="cm-support-chat__typing-dot" />
      <span className="cm-support-chat__typing-dot" />
      <span className="cm-support-chat__typing-dot" />
    </div>
  );
}

function SupportChatWidget() {
  const { isAuthenticated, isInitializing } = useAuth();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState(() => [{ id: 0, role: 'assistant', text: WELCOME_MESSAGE }]);
  const [draft, setDraft] = useState('');
  const [pending, setPending] = useState(false);

  const pendingRef = useRef(false);
  const generationRef = useRef(0);
  const abortRef = useRef(null);
  const panelRef = useRef(null);
  const inputRef = useRef(null);
  const fabRef = useRef(null);
  const logRef = useRef(null);

  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => () => {
    generationRef.current += 1;
    if (abortRef.current) abortRef.current.abort();
  }, []);

  useEffect(() => {
    if (!open) return undefined;
    inputRef.current?.focus();
    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        setOpen(false);
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [open]);

  useEffect(() => {
    if (open && logRef.current) {
      logRef.current.scrollTop = logRef.current.scrollHeight;
    }
  }, [messages, pending, open]);

  const close = useCallback(() => {
    setOpen(false);
    fabRef.current?.focus();
  }, []);

  const clearConversation = useCallback(() => {
    generationRef.current += 1;
    if (abortRef.current) abortRef.current.abort();
    pendingRef.current = false;
    setPending(false);
    setMessages([{ id: nextMessageId++, role: 'assistant', text: WELCOME_MESSAGE }]);
  }, []);

  const send = useCallback(async (rawText) => {
    const text = typeof rawText === 'string' ? rawText.trim() : '';
    if (!text || text.length > MAX_LENGTH || pendingRef.current) return;

    pendingRef.current = true;
    setPending(true);
    setDraft('');
    const generation = generationRef.current;
    const controller = new AbortController();
    abortRef.current = controller;

    setMessages((prev) => [...prev, { id: nextMessageId++, role: 'user', text }]);
    try {
      const data = await sendChatMessage(text, { signal: controller.signal });
      if (generationRef.current !== generation) return;
      setMessages((prev) => [...prev, {
        id: nextMessageId++,
        role: 'assistant',
        text: data.reply,
        unavailable: data.available === false,
      }]);
    } catch (error) {
      if (generationRef.current !== generation || error?.name === 'CanceledError') return;
      if (error?.response?.status === 401) {
        setMessages((prev) => [...prev, {
          id: nextMessageId++,
          role: 'error',
          text: 'Your session has expired. Please sign in again to continue chatting.',
          signIn: true,
          failedMessage: text,
        }]);
      } else {
        setMessages((prev) => [...prev, {
          id: nextMessageId++,
          role: 'error',
          text: getApiErrorMessage(error),
          failedMessage: text,
        }]);
      }
    } finally {
      if (generationRef.current === generation) {
        pendingRef.current = false;
        setPending(false);
      }
    }
  }, []);

  const retry = useCallback((failedMessage) => {
    setMessages((prev) => prev.filter((m) => !(m.role === 'error' && m.failedMessage === failedMessage)));
    send(failedMessage);
  }, [send]);

  const handleKeyDown = (event) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      send(draft);
    }
  };

  const handleSignIn = () => {
    const from = `${location.pathname}${location.search}`;
    close();
    navigate('/login', { state: { from } });
  };

  if (isInitializing || !isAuthenticated) return null;

  const canSend = draft.trim().length > 0 && draft.trim().length <= MAX_LENGTH && !pending;

  return (
    <div className="cm-support-chat">
      {open && (
        <section className="cm-support-chat__panel" role="dialog" aria-label="Customer support chat" ref={panelRef}>
          <header className="cm-support-chat__header">
            <div className="cm-support-chat__title">
              <span className="cm-support-chat__avatar" aria-hidden="true"><ChatIcon /></span>
              <div>
                <h2 className="cm-support-chat__name">Support Assistant</h2>
                <p className="cm-support-chat__hint">Answers questions about using ProductVerse</p>
              </div>
            </div>
            <div className="cm-support-chat__header-actions">
              <button
                type="button"
                className="cm-support-chat__icon-btn"
                onClick={clearConversation}
                disabled={pending}
                aria-label="Clear conversation"
                title="Clear conversation"
              >
                <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M3 6h18" /><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" /><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                </svg>
              </button>
              <button type="button" className="cm-support-chat__icon-btn" onClick={close} aria-label="Close chat">
                <CloseIcon />
              </button>
            </div>
          </header>

          <div className="cm-support-chat__log" role="log" aria-live="polite" aria-label="Conversation" ref={logRef}>
            {messages.map((message) => (
              <div key={message.id} className={`cm-support-chat__row cm-support-chat__row--${message.role}`}>
                <div
                  className={`cm-support-chat__bubble cm-support-chat__bubble--${message.role}${message.unavailable ? ' cm-support-chat__bubble--unavailable' : ''}`}
                >
                  <p className="cm-support-chat__text">{message.text}</p>
                  {message.unavailable && <span className="cm-support-chat__status">Assistant unavailable</span>}
                  {message.signIn && (
                    <button type="button" className="cm-support-chat__retry" onClick={handleSignIn}>
                      Sign in
                    </button>
                  )}
                  {message.role === 'error' && !message.signIn && (
                    <button type="button" className="cm-support-chat__retry" onClick={() => retry(message.failedMessage)} disabled={pending}>
                      Retry
                    </button>
                  )}
                </div>
              </div>
            ))}
            {pending && (
              <div className="cm-support-chat__row cm-support-chat__row--assistant">
                <TypingIndicator />
              </div>
            )}
          </div>

          <form
            className="cm-support-chat__composer"
            onSubmit={(event) => {
              event.preventDefault();
              send(draft);
            }}
          >
            <label className="cm-sr-only" htmlFor="cm-support-chat-input">Message the support assistant</label>
            <textarea
              id="cm-support-chat-input"
              ref={inputRef}
              className="cm-support-chat__input"
              value={draft}
              onChange={(event) => setDraft(event.target.value.slice(0, MAX_LENGTH))}
              onKeyDown={handleKeyDown}
              placeholder="Ask about using ProductVerse…"
              rows={1}
              maxLength={MAX_LENGTH}
              disabled={pending}
            />
            <div className="cm-support-chat__composer-foot">
              <span className="cm-support-chat__counter">{draft.length}/{MAX_LENGTH}</span>
              <button type="submit" className="cm-support-chat__send" disabled={!canSend} aria-label="Send message">
                <SendIcon />
                <span>Send</span>
              </button>
            </div>
          </form>
        </section>
      )}

      <button
        type="button"
        ref={fabRef}
        className="cm-support-chat__fab"
        onClick={() => setOpen((value) => !value)}
        aria-label={open ? 'Close customer support chat' : 'Open customer support chat'}
        aria-expanded={open}
      >
        {open ? <CloseIcon /> : <ChatIcon />}
      </button>
    </div>
  );
}

export default SupportChatWidget;
