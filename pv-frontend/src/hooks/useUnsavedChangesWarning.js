import { useEffect, useRef } from 'react';

const DEFAULT_MESSAGE = 'You have unsaved design changes. Leave without saving?';

function isModifiedClick(event) {
  return event.metaKey || event.ctrlKey || event.shiftKey || event.altKey;
}

export default function useUnsavedChangesWarning(when, message = DEFAULT_MESSAGE) {
  const whenRef = useRef(when);
  const guardPushedRef = useRef(false);
  const allowLeaveRef = useRef(false);

  useEffect(() => {
    whenRef.current = when;
  }, [when]);

  useEffect(() => {
    const handleBeforeUnload = (event) => {
      if (!whenRef.current) return;
      event.preventDefault();
      event.returnValue = '';
    };

    const handleLinkClick = (event) => {
      if (
        !whenRef.current ||
        event.defaultPrevented ||
        event.button !== 0 ||
        isModifiedClick(event)
      ) {
        return;
      }

      const anchor = event.target instanceof Element ? event.target.closest('a[href]') : null;
      if (!anchor || (anchor.target && anchor.target !== '_self') || anchor.hasAttribute('download')) {
        return;
      }

      let url;
      try {
        url = new URL(anchor.href, window.location.href);
      } catch {
        return;
      }

      if (url.origin !== window.location.origin) return;
      if (
        url.pathname === window.location.pathname &&
        url.search === window.location.search &&
        Boolean(url.hash)
      ) {
        return;
      }

      if (!window.confirm(message)) {
        event.preventDefault();
        event.stopPropagation();
      }
    };

    const handlePopState = () => {
      if (!whenRef.current || allowLeaveRef.current) return;

      if (!window.confirm(message)) {
        const state =
          window.history.state && typeof window.history.state === 'object'
            ? window.history.state
            : {};
        window.history.pushState({ ...state, cmUnsavedGuard: true }, '', window.location.href);
        return;
      }

      allowLeaveRef.current = true;
      window.history.go(-1);
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    document.addEventListener('click', handleLinkClick, true);
    window.addEventListener('popstate', handlePopState);

    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
      document.removeEventListener('click', handleLinkClick, true);
      window.removeEventListener('popstate', handlePopState);
    };
  }, [message]);

  useEffect(() => {
    if (!when || guardPushedRef.current) return;

    // Keep the browser on this entry once, so Back/Forward can be confirmed
    // without React Router unmounting the editor first.
    const state =
      window.history.state && typeof window.history.state === 'object' ? window.history.state : {};
    window.history.pushState({ ...state, cmUnsavedGuard: true }, '', window.location.href);
    guardPushedRef.current = true;
  }, [when]);
}
