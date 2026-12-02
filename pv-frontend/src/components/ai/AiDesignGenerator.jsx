import { forwardRef, useEffect, useId, useImperativeHandle, useRef, useState } from 'react';
import { generateAiImage } from '../../services/aiImage';
import { getApiErrorMessage, getApiFieldErrors } from '../../utils/apiError';
import { DEMO_SAMPLES } from './demoSamples';
import './AiDesignGenerator.css';

const MAX_PROMPT_LENGTH = 500;
const FREE_TIER_COOLDOWN_SECONDS = 45;
const ERROR_COOLDOWN_SECONDS = 8;
const GENERATION_SIZE = 768;

const STYLE_PRESETS = [
  {
    id: 'minimalist',
    label: 'Minimalist',
    note: 'Clean geometry',
    from: '#e7efe9',
    mid: '#a8c1b6',
    to: '#3d5a52',
    examples: [
      'A single-line mountain badge',
      'A minimal botanical leaf in a circle',
      'A geometric sun over calm waves',
    ],
  },
  {
    id: 'anime',
    label: 'Anime',
    note: 'Bold linework',
    from: '#ffd9e3',
    mid: '#f08aa6',
    to: '#43315d',
    examples: [
      'A Goku-inspired anime hero, dynamic pose',
      'A cherry-blossom warrior emblem',
      'A mecha pilot badge with speed lines',
    ],
  },
  {
    id: 'streetwear',
    label: 'Streetwear',
    note: 'Screen-print',
    from: '#f5d36b',
    mid: '#e47b45',
    to: '#25211b',
    examples: [
      'A graffiti tiger head, sticker art',
      'A skull with lightning bolts',
      'An urban breakdance silhouette with halftone',
    ],
  },
  {
    id: 'vintage',
    label: 'Vintage',
    note: 'Retro texture',
    from: '#efe1c3',
    mid: '#c08b52',
    to: '#52382a',
    examples: [
      'A 1970s national park badge',
      'A retro motorcycle sunset emblem',
      'A distressed coffee roasters seal',
    ],
  },
  {
    id: 'cyberpunk',
    label: 'Cyberpunk',
    note: 'Neon tech',
    from: '#a7f3e4',
    mid: '#4d7cff',
    to: '#241544',
    examples: [
      'A neon cyberpunk fox head',
      'A glitch circuit skull',
      'A futuristic skyline in electric color',
    ],
  },
  {
    id: 'typography',
    label: 'Typography',
    note: 'Letter-led',
    from: '#f1ece0',
    mid: '#c9bea4',
    to: '#2c2a26',
    examples: [
      'The words "STAY WILD" in bold lettering',
      'A retro badge with the word "ORIGINAL"',
      'A stacked "MAKE IT YOURS" wordmark',
    ],
  },
  {
    id: 'abstract',
    label: 'Abstract',
    note: 'Shape & color',
    from: '#d9f2ec',
    mid: '#79bfb1',
    to: '#244b53',
    examples: [
      'Layered organic shapes in teal and sand',
      'A flowing ribbon composition',
      'A bold geometric collage with depth',
    ],
  },
];

const COMPOSITIONS = [
  { id: 'centered', label: 'Centered' },
  { id: 'badge', label: 'Badge / emblem' },
  { id: 'full', label: 'Large / edge-to-edge' },
];

const BACKGROUNDS = [
  { id: 'transparent', label: 'Transparent preferred' },
  { id: 'white', label: 'Flat white' },
  { id: 'dark', label: 'Deep neutral' },
];

function formatReason(data) {
  switch (data?.reason) {
    case 'rate_limited':
      return 'The free image provider reached its limit. Give it a short break, then try again once.';
    case 'timeout':
      return 'The free provider took too long to answer. The artwork was not generated. Try again after the short wait.';
    case 'unavailable':
      return 'AI generation is not configured right now. You can still build the design manually.';
    case 'invalid_response':
      return 'The provider returned something that was not a usable image. No artwork was added.';
    default:
      return 'The provider could not generate artwork this time. No artwork was added.';
  }
}

function thumbnailLabel(result) {
  if (result.isSample) return 'Demo sample';
  const prompt = String(result.prompt || '').trim();
  return prompt.length > 44 ? `${prompt.slice(0, 44)}…` : prompt || 'Generated artwork';
}

const AiDesignGenerator = forwardRef(function AiDesignGenerator({
  productName = '',
  productColor = '',
  productColorHex = '',
  placement = 'front',
  onPlacementChange,
  onApprove,
  disabled = false,
}, ref) {
  const promptId = useId();
  const styleLabelId = useId();
  const sectionRef = useRef(null);
  const promptRef = useRef(null);
  const [prompt, setPrompt] = useState('');
  const [style, setStyle] = useState('minimalist');
  const [composition, setComposition] = useState('centered');
  const [background, setBackground] = useState('transparent');
  const [pending, setPending] = useState(false);
  const [applying, setApplying] = useState(false);
  const [startedAt, setStartedAt] = useState(0);
  const [now, setNow] = useState(() => Date.now());
  const [cooldownUntil, setCooldownUntil] = useState(0);
  const [result, setResult] = useState(null);
  const [gallery, setGallery] = useState([]);
  const [error, setError] = useState('');
  const [applied, setApplied] = useState(false);
  const [showSamples, setShowSamples] = useState(false);
  const pendingRef = useRef(false);
  const generationRef = useRef(0);
  const abortRef = useRef(null);
  const nextResultId = useRef(0);

  const activeStyle = STYLE_PRESETS.find((preset) => preset.id === style) ?? STYLE_PRESETS[0];

  useEffect(() => {
    return () => {
      generationRef.current += 1;
      abortRef.current?.abort();
    };
  }, []);

  useEffect(() => {
    if (!pending && cooldownUntil <= Date.now()) return undefined;
    const interval = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(interval);
  }, [pending, cooldownUntil]);

  const elapsed =
    pending && startedAt ? Math.max(0, Math.floor((now - startedAt) / 1000)) : 0;
  const cooldownRemaining = cooldownUntil
    ? Math.max(0, Math.ceil((cooldownUntil - now) / 1000))
    : 0;
  const canGenerate =
    !disabled && !pending && prompt.trim().length > 0 && cooldownRemaining === 0;

  const startCooldown = (seconds) => {
    if (!Number.isFinite(seconds) || seconds <= 0) return;
    setNow(Date.now());
    setCooldownUntil(Date.now() + seconds * 1000);
  };

  const addResult = (candidate) => {
    nextResultId.current += 1;
    const nextResult = { ...candidate, id: nextResultId.current };
    setGallery((current) => [nextResult, ...current].slice(0, 8));
    setResult(nextResult);
  };

  const runGeneration = async () => {
    const trimmedPrompt = prompt.trim();
    if (!trimmedPrompt || pendingRef.current || disabled) return;

    pendingRef.current = true;
    setPending(true);
    setError('');
    setApplied(false);
    setStartedAt(Date.now());
    setNow(Date.now());

    const generation = ++generationRef.current;
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const data = await generateAiImage({
        prompt: trimmedPrompt,
        width: GENERATION_SIZE,
        height: GENERATION_SIZE,
        style,
        productName,
        placement,
        composition,
        background,
        signal: controller.signal,
      });
      if (generation !== generationRef.current) return;

      if (data?.available && data.imageUrl) {
        addResult({
          url: data.imageUrl,
          format: data.format || '',
          hasAlpha: Boolean(data.hasAlpha),
          transparentRequested: Boolean(data.transparentRequested),
          prompt: trimmedPrompt,
          style,
          isSample: false,
        });
        startCooldown(FREE_TIER_COOLDOWN_SECONDS);
      } else {
        setError(formatReason(data));
        if (data?.reason === 'rate_limited') {
          startCooldown(data.retryAfterSeconds || FREE_TIER_COOLDOWN_SECONDS);
        } else if (data?.reason === 'timeout') {
          startCooldown(15);
        } else {
          startCooldown(ERROR_COOLDOWN_SECONDS);
        }
      }
    } catch (generationError) {
      if (
        generation !== generationRef.current ||
        generationError?.name === 'CanceledError' ||
        generationError?.code === 'ERR_CANCELED'
      ) {
        return;
      }

      if (generationError?.code === 'ECONNABORTED') {
        setError(
          'The request took too long and was stopped. The free provider may be busy. Try once more after the short wait.',
        );
        startCooldown(15);
        return;
      }

      if (!generationError?.response) {
        setError(getApiErrorMessage(generationError));
        startCooldown(5);
        return;
      }

      if (generationError.response.status === 401) {
        setError('Your session expired. Sign in again before generating artwork.');
        return;
      }

      const fieldErrors = getApiFieldErrors(generationError, [
        'prompt',
        'style',
        'productName',
        'placement',
        'composition',
        'background',
      ]);
      const firstFieldError = Object.values(fieldErrors)[0];
      setError(firstFieldError || getApiErrorMessage(generationError));
      startCooldown(ERROR_COOLDOWN_SECONDS);
    } finally {
      if (generation === generationRef.current) {
        pendingRef.current = false;
        setPending(false);
      }
    }
  };

  const handleApply = async () => {
    if (!result || pending || applying || disabled) return;
    setApplying(true);
    setError('');
    try {
      await onApprove?.(result.url, {
        isSample: result.isSample,
        hasAlpha: result.hasAlpha,
        format: result.format,
      });
      setApplied(true);
    } catch (applyError) {
      setError(applyError?.message || 'The artwork could not be added to the canvas.');
    } finally {
      setApplying(false);
    }
  };

  const handleDiscard = () => {
    if (!result || pending) return;
    if (!result.isSample) {
      setGallery((current) => current.filter((item) => item.id !== result.id));
    }
    setResult(null);
    setApplied(false);
    setError('');
  };

  const handleSamplePick = (sample) => {
    setResult({
      id: `sample-${sample.id}`,
      url: sample.url,
      isSample: true,
      hasAlpha: false,
      transparentRequested: false,
      format: 'svg',
      prompt: sample.name,
    });
    setApplied(false);
    setError('');
  };

  const selectedStyle = style;
  const transparentDelivered = result && !result.isSample && result.hasAlpha;
  const transparencyMissed =
    result && !result.isSample && result.transparentRequested && !result.hasAlpha;
  const actionDisabled = pending || applying || disabled;

  const focusPrompt = () => {
    sectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    promptRef.current?.focus({ preventScroll: true });
  };

  const generate = () => {
    if (!prompt.trim()) {
      focusPrompt();
      return;
    }
    if (disabled || pendingRef.current || cooldownRemaining > 0) return;
    runGeneration();
  };

  useImperativeHandle(ref, () => ({ focusPrompt, generate }));

  const generateLabel = pending
    ? `Generating… ${elapsed}s`
    : cooldownRemaining > 0
      ? `Try again in ${cooldownRemaining}s`
      : 'Generate artwork';

  return (
    <section ref={sectionRef} className="cm-ai-studio" aria-labelledby="cm-ai-studio-title">
      <header className="cm-ai-studio__head">
        <span className="cm-ai-studio__eyebrow">
          <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
            <path d="M12 3.5 13.8 9l5.5 1.8-5.5 1.8L12 18l-1.8-5.4L4.7 10.8 10.2 9 12 3.5Z" strokeLinejoin="round" />
            <path d="M18.5 16.5 19.2 18.6l2.1.7-2.1.7-.7 2.1-.7-2.1-2.1-.7 2.1-.7.7-2.1Z" strokeLinejoin="round" />
          </svg>
          AI design generator
        </span>
        <h2 id="cm-ai-studio-title">Turn a prompt into printable artwork</h2>
        <p>
          Describe the graphic you want. We ask the provider for flat, print-only artwork — never a
          T-shirt photo or mockup — then you refine it on the canvas.
        </p>
      </header>

      <div className="cm-ai-studio__context" aria-label="Design context">
        <div className="cm-ai-studio__context-item">
          <span className="cm-ai-studio__context-label">Product</span>
          <span className="cm-ai-studio__context-value" title={productName || 'No product selected'}>
            {productName || 'No product selected yet'}
          </span>
          {productColor && (
            <span className="cm-ai-studio__context-color">
              <span
                className="cm-ai-studio__context-swatch"
                style={productColorHex ? { backgroundColor: productColorHex } : undefined}
                aria-hidden="true"
              />
              {productColor}
            </span>
          )}
        </div>
        <div className="cm-ai-studio__context-item">
          <span className="cm-ai-studio__context-label">Print side</span>
          <div className="cm-ai-studio__segmented" role="group" aria-label="Print side">
            {['front', 'back'].map((side) => (
              <button
                key={side}
                type="button"
                className={placement === side ? 'is-active' : ''}
                aria-pressed={placement === side}
                onClick={() => onPlacementChange?.(side)}
                disabled={pending || applying || disabled}
              >
                {side === 'front' ? 'Front' : 'Back'}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="cm-ai-studio__composer">
        <label className="cm-ai-studio__label" htmlFor={promptId}>
          Describe the artwork
        </label>
        <textarea
          id={promptId}
          ref={promptRef}
          className="cm-ai-studio__prompt"
          value={prompt}
          onChange={(event) => setPrompt(event.target.value.slice(0, MAX_PROMPT_LENGTH))}
          maxLength={MAX_PROMPT_LENGTH}
          rows={3}
          placeholder="e.g. a Goku-inspired anime hero, dynamic pose, bold outlines"
          disabled={pending || applying || disabled}
          aria-describedby="cm-ai-studio-prompt-help"
        />
        <div className="cm-ai-studio__composer-meta">
          <span id="cm-ai-studio-prompt-help">Describe the subject, not the clothing.</span>
          <span className={prompt.length >= MAX_PROMPT_LENGTH ? 'is-limit' : ''}>
            {prompt.length}/{MAX_PROMPT_LENGTH}
          </span>
        </div>
        <div className="cm-ai-studio__examples" aria-label="Example prompts">
          {activeStyle.examples.map((example) => (
            <button
              key={example}
              type="button"
              className="cm-ai-studio__example"
              onClick={() => setPrompt(example)}
              disabled={pending || applying || disabled}
            >
              {example}
            </button>
          ))}
        </div>
      </div>

      <fieldset className="cm-ai-studio__styles">
        <legend className="cm-ai-studio__label" id={styleLabelId}>
          Visual style
        </legend>
        <div className="cm-ai-studio__style-grid" aria-labelledby={styleLabelId}>
          {STYLE_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              className={`cm-ai-studio__style ${selectedStyle === preset.id ? 'is-selected' : ''}`}
              onClick={() => setStyle(preset.id)}
              aria-pressed={selectedStyle === preset.id}
              disabled={pending || applying || disabled}
              title={preset.note}
            >
              <span
                className="cm-ai-studio__style-art"
                style={{
                  '--style-from': preset.from,
                  '--style-mid': preset.mid,
                  '--style-to': preset.to,
                }}
                aria-hidden="true"
              >
                <span className="cm-ai-studio__style-shape" />
              </span>
              <span className="cm-ai-studio__style-label">{preset.label}</span>
            </button>
          ))}
        </div>
      </fieldset>

      <div className="cm-ai-studio__options">
        <div className="cm-ai-studio__option">
          <label className="cm-ai-studio__label" htmlFor="cm-ai-composition">
            Composition
          </label>
          <select
            id="cm-ai-composition"
            className="cm-ai-studio__select"
            value={composition}
            onChange={(event) => setComposition(event.target.value)}
            disabled={pending || applying || disabled}
          >
            {COMPOSITIONS.map((option) => (
              <option key={option.id} value={option.id}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
        <div className="cm-ai-studio__option">
          <label className="cm-ai-studio__label" htmlFor="cm-ai-background">
            Background
          </label>
          <select
            id="cm-ai-background"
            className="cm-ai-studio__select"
            value={background}
            onChange={(event) => setBackground(event.target.value)}
            disabled={pending || applying || disabled}
          >
            {BACKGROUNDS.map((option) => (
              <option key={option.id} value={option.id}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <p className="cm-ai-studio__transparency-hint">
        Transparency is requested, not assumed. The format and alpha channel are checked after
        generation and reported below.
      </p>

      <button
        type="button"
        className="cm-ai-studio__generate"
        onClick={runGeneration}
        disabled={!canGenerate}
      >
        {pending ? (
          <span className="cm-ai-studio__spinner" aria-hidden="true" />
        ) : (
          <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
            <path d="M12 4v16M4 12h16" strokeLinecap="round" />
          </svg>
        )}
        {generateLabel}
      </button>

      {pending && (
        <div className="cm-ai-studio__progress" role="status" aria-live="polite">
          <span className="cm-ai-studio__progress-track" aria-hidden="true">
            <span className="cm-ai-studio__progress-bar" />
          </span>
          <p>
            Working on your artwork… {elapsed}s elapsed. The free provider usually answers in
            10–60 seconds and can take up to about 90 seconds.
          </p>
        </div>
      )}

      {error && (
        <div className="cm-ai-studio__notice" role="alert">
          <p>{error}</p>
          {cooldownRemaining > 0 && (
            <p className="cm-ai-studio__notice-sub">
              The generate button unlocks in {cooldownRemaining}s. Nothing will retry automatically.
            </p>
          )}
        </div>
      )}

      {result && (
        <div className="cm-ai-studio__result" aria-live="polite">
          <div
            className={`cm-ai-studio__preview ${transparentDelivered ? 'is-transparent' : ''}`}
          >
            <img
              src={result.url}
              alt={
                result.isSample
                  ? `Demo sample: ${result.prompt}`
                  : `Generated artwork: ${result.prompt}`
              }
            />
            <span className={`cm-ai-studio__tag ${result.isSample ? 'is-sample' : ''}`}>
              {result.isSample ? 'Demo sample — not AI-generated' : 'AI generated'}
            </span>
          </div>

          <div className="cm-ai-studio__meta">
            {result.isSample ? (
              <span className="cm-ai-studio__chip">Bundled offline artwork</span>
            ) : (
              <>
                <span className="cm-ai-studio__chip">{result.format?.toUpperCase() || 'IMAGE'}</span>
                <span className={`cm-ai-studio__chip ${transparentDelivered ? 'is-good' : ''}`}>
                  {transparentDelivered
                    ? 'Transparent alpha verified'
                    : result.transparentRequested
                      ? 'Opaque — no alpha delivered'
                      : 'Opaque background'}
                </span>
              </>
            )}
          </div>

          {transparencyMissed && (
            <p className="cm-ai-studio__result-note">
              The free provider returned an opaque {result.format || 'image'} even though
              transparency was requested. It will be placed with that background; transparency was
              not simulated.
            </p>
          )}

          {applied && (
            <p className="cm-ai-studio__applied" role="status">
              Added to the canvas. Switch to the 2D editor to move, resize or restyle it, then save.
            </p>
          )}

          <div className="cm-ai-studio__actions">
            <button
              type="button"
              className="cm-ai-studio__action is-primary"
              onClick={handleApply}
              disabled={actionDisabled}
            >
              {applying ? 'Adding…' : 'Add to canvas'}
            </button>
            {!result.isSample && (
              <button
                type="button"
                className="cm-ai-studio__action"
                onClick={runGeneration}
                disabled={!canGenerate}
              >
                {cooldownRemaining > 0 ? `Regenerate (${cooldownRemaining}s)` : 'Regenerate'}
              </button>
            )}
            <button
              type="button"
              className="cm-ai-studio__action is-quiet"
              onClick={handleDiscard}
              disabled={actionDisabled}
            >
              Discard
            </button>
          </div>
        </div>
      )}

      {gallery.length > 0 && (
        <div className="cm-ai-studio__gallery">
          <div className="cm-ai-studio__gallery-head">
            <span className="cm-ai-studio__label">This session</span>
            <span>{gallery.length === 1 ? '1 artwork' : `${gallery.length} artworks`}</span>
          </div>
          <div className="cm-ai-studio__gallery-grid">
            {gallery.map((item) => (
              <button
                key={item.id}
                type="button"
                className={`cm-ai-studio__gallery-item ${
                  result?.id === item.id ? 'is-selected' : ''
                }`}
                onClick={() => {
                  setResult(item);
                  setApplied(false);
                  setError('');
                }}
                aria-pressed={result?.id === item.id}
                title={thumbnailLabel(item)}
              >
                <img src={item.url} alt={thumbnailLabel(item)} />
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="cm-ai-studio__samples">
        <button
          type="button"
          className="cm-ai-studio__samples-toggle"
          onClick={() => setShowSamples((current) => !current)}
          aria-expanded={showSamples}
          disabled={pending || applying}
        >
          {showSamples ? 'Hide offline demo samples' : 'Provider unavailable? Open offline demo samples'}
        </button>
        {showSamples && (
          <div className="cm-ai-studio__samples-panel">
            <p>
              These are bundled static samples, not AI-generated results. Use them to keep editing
              while the free provider is busy.
            </p>
            <div className="cm-ai-studio__samples-grid">
              {DEMO_SAMPLES.map((sample) => (
                <button
                  key={sample.id}
                  type="button"
                  className={`cm-ai-studio__sample ${
                    result?.id === `sample-${sample.id}` ? 'is-selected' : ''
                  }`}
                  onClick={() => handleSamplePick(sample)}
                  aria-pressed={result?.id === `sample-${sample.id}`}
                  disabled={pending || applying}
                >
                  <img src={sample.url} alt={`Demo sample: ${sample.name}`} />
                  <span>{sample.name}</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      <p className="cm-ai-studio__footnote">
        Free provider: about one image every 45 seconds. Generated text can be imperfect — edit it
        with real typography tools on the canvas. Provider links are downloaded into your design,
        so your artwork does not depend on the link staying online.
      </p>
    </section>
  );
});

export default AiDesignGenerator;
