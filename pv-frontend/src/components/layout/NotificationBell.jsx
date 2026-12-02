import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  fetchNotifications,
  fetchUnreadCount,
  markAllNotificationsRead,
  markNotificationRead,
} from '../../services/notifications';
import { getApiErrorMessage } from '../../utils/apiError';
import { formatDateTime } from '../../utils/format';
import './NotificationBell.css';

function NotificationBell() {
  const navigate = useNavigate();
  const panelRef = useRef(null);
  const [open, setOpen] = useState(false);
  const [unread, setUnread] = useState(0);
  const [state, setState] = useState({ loading: false, items: [], error: '', loaded: false });

  useEffect(() => {
    let cancelled = false;
    const controller = new AbortController();

    const loadCount = () => {
      fetchUnreadCount({ signal: controller.signal })
        .then((count) => {
          if (!cancelled) setUnread(count);
        })
        .catch(() => {
          // Silent: the badge simply stays at its last known value.
        });
    };

    loadCount();
    const timer = setInterval(loadCount, 60000);

    return () => {
      cancelled = true;
      clearInterval(timer);
      controller.abort();
    };
  }, []);

  useEffect(() => {
    if (!open) return undefined;

    const handleClick = (event) => {
      if (panelRef.current && !panelRef.current.contains(event.target)) {
        setOpen(false);
      }
    };
    const handleKey = (event) => {
      if (event.key === 'Escape') setOpen(false);
    };

    document.addEventListener('mousedown', handleClick);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleClick);
      document.removeEventListener('keydown', handleKey);
    };
  }, [open]);

  const loadList = async () => {
    setState((prev) => ({ ...prev, loading: true, error: '' }));
    try {
      const page = await fetchNotifications({ page: 0, size: 10 });
      setState({ loading: false, items: page.content, error: '', loaded: true });
    } catch (error) {
      setState({ loading: false, items: [], error: getApiErrorMessage(error), loaded: true });
    }
  };

  const toggle = () => {
    const next = !open;
    setOpen(next);
    if (next) loadList();
  };

  const handleItem = async (notification) => {
    setOpen(false);
    if (!notification.read) {
      try {
        await markNotificationRead(notification.id);
        setUnread((count) => Math.max(0, count - 1));
      } catch {
        // Navigation still proceeds; the next poll reconciles the badge.
      }
    }
    if (notification.link) {
      navigate(notification.link);
    }
  };

  const handleMarkAll = async () => {
    try {
      await markAllNotificationsRead();
      setUnread(0);
      setState((prev) => ({ ...prev, items: prev.items.map((item) => ({ ...item, read: true })) }));
    } catch (error) {
      setState((prev) => ({ ...prev, error: getApiErrorMessage(error) }));
    }
  };

  return (
    <div className="cm-notif" ref={panelRef}>
      <button
        type="button"
        className="cm-notif__trigger"
        onClick={toggle}
        aria-label={unread > 0 ? `Notifications, ${unread} unread` : 'Notifications'}
        aria-expanded={open}
      >
        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
          <path d="M13.73 21a2 2 0 0 1-3.46 0" />
        </svg>
        {unread > 0 && <span className="cm-notif__badge">{unread > 9 ? '9+' : unread}</span>}
      </button>

      {open && (
        <div className="cm-notif__panel" role="dialog" aria-label="Notifications">
          <div className="cm-notif__header">
            <strong>Notifications</strong>
            <button type="button" className="cm-notif__mark-all" onClick={handleMarkAll} disabled={unread === 0 && state.items.every((i) => i.read)}>
              Mark all read
            </button>
          </div>

          {state.loading && !state.loaded && (
            <div className="cm-notif__empty">Loading notifications…</div>
          )}

          {state.error && <div className="cm-notif__error">{state.error}</div>}

          {!state.loading && state.loaded && state.items.length === 0 && !state.error && (
            <div className="cm-notif__empty">You have no notifications yet.</div>
          )}

          {state.items.length > 0 && (
            <ul className="cm-notif__list">
              {state.items.map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    className={`cm-notif__item${item.read ? '' : ' is-unread'}`}
                    onClick={() => handleItem(item)}
                  >
                    <span className="cm-notif__item-title">
                      {!item.read && <span className="cm-notif__dot" aria-hidden="true" />}
                      {item.title}
                    </span>
                    <span className="cm-notif__item-message">{item.message}</span>
                    <span className="cm-notif__item-time">{formatDateTime(item.createdAt)}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}

export default NotificationBell;
