import { useEffect, useId, useMemo, useRef, useState } from 'react';
import './SearchField.css';

const EMPTY_LIST = [];

function SearchField({
  label,
  value,
  onChange,
  onSubmit,
  onClear,
  placeholder = 'Search…',
  busy = false,
  suggestions = EMPTY_LIST,
  onSuggestionSelect,
  recents = EMPTY_LIST,
  onRecentSelect,
  variant = 'inline',
  emptyMessage = '',
  className = '',
}) {
  const reactId = useId();
  const listId = `cm-search-list-${reactId.replace(/[^a-zA-Z0-9-]/g, '')}`;
  const inputId = `cm-search-input-${reactId.replace(/[^a-zA-Z0-9-]/g, '')}`;
  const rootRef = useRef(null);
  const inputRef = useRef(null);
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);

  const query = value.trim();
  const recentItems = useMemo(() => recents.filter(Boolean).slice(0, 5), [recents]);

  const items = useMemo(() => {
    if (query === '') {
      return recentItems.map((text) => ({
        kind: 'recent',
        key: `recent:${text}`,
        text,
        label: text,
      }));
    }
    return suggestions
      .filter((item) => item && item.label)
      .slice(0, 6)
      .map((item, index) => ({
        kind: 'suggestion',
        key: `suggestion:${item.id ?? index}`,
        label: item.label,
        hint: item.hint,
      }));
  }, [query, recentItems, suggestions]);

  const itemsKey = items.map((item) => item.key).join('\n');
  const [lastItemsKey, setLastItemsKey] = useState(itemsKey);
  if (itemsKey !== lastItemsKey) {
    setLastItemsKey(itemsKey);
    setActiveIndex(-1);
  }

  useEffect(() => {
    if (!open) return undefined;
    const handlePointerDown = (event) => {
      if (!rootRef.current?.contains(event.target)) setOpen(false);
    };
    document.addEventListener('pointerdown', handlePointerDown);
    return () => document.removeEventListener('pointerdown', handlePointerDown);
  }, [open]);

  const selectItem = (item) => {
    setOpen(false);
    if (item.kind === 'recent') {
      onRecentSelect?.(item.text);
      return;
    }
    onSuggestionSelect?.(item);
  };

  const handleChange = (event) => {
    onChange?.(event.target.value);
    setOpen(true);
  };

  const handleClear = () => {
    onChange?.('');
    onClear?.();
    inputRef.current?.focus();
    setOpen(true);
  };

  const handleKeyDown = (event) => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      if (items.length === 0) return;
      event.preventDefault();
      setOpen(true);
      setActiveIndex((current) => {
        const delta = event.key === 'ArrowDown' ? 1 : -1;
        const next = current + delta;
        if (next < 0) return items.length - 1;
        if (next >= items.length) return 0;
        return next;
      });
      return;
    }
    if (event.key === 'Enter') {
      if (open && activeIndex >= 0 && items[activeIndex]) {
        event.preventDefault();
        selectItem(items[activeIndex]);
        return;
      }
      onSubmit?.(value);
      return;
    }
    if (event.key === 'Escape' && open) {
      setOpen(false);
    }
  };

  const showMenu = open && (items.length > 0 || (query !== '' && emptyMessage !== ''));
  const showRecentsHeader = query === '' && recentItems.length > 0;

  return (
    <div ref={rootRef} className={`cm-search cm-search--${variant} ${className}`.trim()}>
      {label && (
        <label className="cm-sr-only" htmlFor={inputId}>
          {label}
        </label>
      )}

      <div className="cm-search__frame" data-open={showMenu || undefined}>
        <svg
          className="cm-search__icon"
          viewBox="0 0 24 24"
          width="20"
          height="20"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          aria-hidden="true"
        >
          <circle cx="11" cy="11" r="7" />
          <path d="m16.5 16.5 4 4" />
        </svg>

        <input
          ref={inputRef}
          id={inputId}
          className="cm-search__input"
          type="text"
          role="combobox"
          value={value}
          onChange={handleChange}
          onFocus={() => setOpen(true)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          autoComplete="off"
          spellCheck="false"
          aria-expanded={showMenu}
          aria-controls={showMenu ? listId : undefined}
          aria-activedescendant={
            showMenu && activeIndex >= 0 ? `${listId}-${activeIndex}` : undefined
          }
          aria-autocomplete="list"
        />

        {busy && <span className="cm-search__spinner" aria-hidden="true" />}

        {!busy && value !== '' && (
          <button
            type="button"
            className="cm-search__clear"
            onClick={handleClear}
            aria-label="Clear search"
          >
            <svg
              viewBox="0 0 24 24"
              width="16"
              height="16"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <path d="m6 6 12 12M18 6 6 18" />
            </svg>
          </button>
        )}
      </div>

      {showMenu && (
        <ul id={listId} className="cm-search__menu" role="listbox">
          {showRecentsHeader && (
            <li className="cm-search__group" role="presentation">
              Recent searches
            </li>
          )}
          {items.length === 0 ? (
            <li className="cm-search__empty" role="presentation">
              {emptyMessage}
            </li>
          ) : (
            items.map((item, index) => (
              <li
                key={item.key}
                id={`${listId}-${index}`}
                role="option"
                aria-selected={index === activeIndex}
                className={`cm-search__option${index === activeIndex ? ' is-active' : ''}`.trim()}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => selectItem(item)}
              >
                <svg
                  className="cm-search__option-icon"
                  viewBox="0 0 24 24"
                  width="15"
                  height="15"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  aria-hidden="true"
                >
                  {item.kind === 'recent' ? (
                    <>
                      <circle cx="12" cy="12" r="8" />
                      <path d="M12 8v4.4l2.8 1.7" />
                    </>
                  ) : (
                    <>
                      <circle cx="11" cy="11" r="6.5" />
                      <path d="m15.8 15.8 3.7 3.7" />
                    </>
                  )}
                </svg>
                <span className="cm-search__option-label">{item.label}</span>
                {item.hint && <span className="cm-search__option-hint">{item.hint}</span>}
              </li>
            ))
          )}
        </ul>
      )}
    </div>
  );
}

export default SearchField;
