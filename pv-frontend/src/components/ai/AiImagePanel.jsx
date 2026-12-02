import { useEffect, useId, useRef, useState } from 'react';
import Button from '../common/Button';
import { generateAiImage } from '../../services/aiImage';
import { getApiErrorMessage } from '../../utils/apiError';
import { DEMO_SAMPLES } from './demoSamples';
import './AiImagePanel.css';

const MAX_PROMPT_LENGTH = 500;
const GENERATING_HINT = 'Generating… this can take up to a minute on the free provider.';

function AiImagePanel({ onApprove, approveLabel = 'Use this image', maxUrlLength = 0, disabled = false }) {
  const promptId = useId();
  const [prompt, setPrompt] = useState('');
  const [pending, setPending] = useState(false);
  const [result, setResult] = useState(null); // { url, isSample }
  const [error, setError] = useState('');
  const [applied, setApplied] = useState(false);
  const pendingRef = useRef(false);
  const generationRef = useRef(0);
  const abortRef = useRef(null);

  useEffect(() => {
    return () => {
      generationRef.current += 1;
      abortRef.current?.abort();
    };
  }, []);

  const runGeneration = async () => {
    const text = prompt.trim();
    if (!text || pendingRef.current || disabled) return;

    pendingRef.current = true;
    setPending(true);
    setError('');
    setApplied(false);
    setResult(null);

    const generation = ++generationRef.current;
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const data = await generateAiImage({ prompt: text, signal: controller.signal });
      if (generation !== generationRef.current) return;
      if (data.available && data.imageUrl) {
        setResult({ url: data.imageUrl, isSample: false });
      } else {
        setError('AI generation is unavailable right now — the free provider may be busy or out of quota.');
      }
    } catch (generationError) {
      if (generation !== generationRef.current || generationError?.name === 'CanceledError') return;
      setError(`${getApiErrorMessage(generationError)} You can retry, or use a demo sample below.`);
    } finally {
      if (generation === generationRef.current) {
        pendingRef.current = false;
        setPending(false);
      }
    }
  };

  const handleApprove = () => {
    if (!result || pending) return;
    if (maxUrlLength > 0 && result.url.length > maxUrlLength) {
      setError(
        `This image link is ${result.url.length.toLocaleString()} characters, which exceeds the ${maxUrlLength.toLocaleString()} character storage limit. Try a shorter prompt, or pick a demo sample.`,
      );
      return;
    }
    setApplied(true);
    onApprove(result.url, { isSample: result.isSample });
  };

  const handleDiscard = () => {
    setResult(null);
    setApplied(false);
    setError('');
  };

  const handleSamplePick = (sample) => {
    setResult({ url: sample.url, isSample: true });
    setError('');
    setApplied(false);
  };

  const canGenerate = !disabled && !pending && prompt.trim().length > 0;
  const urlTooLong = result && maxUrlLength > 0 && result.url.length > maxUrlLength;

  return (
    <div className="cm-ai-panel">
      <div className="cm-field">
        <label className="cm-field__label" htmlFor={promptId}>
          Describe the image
        </label>
        <textarea
          id={promptId}
          className="cm-ai-panel__prompt"
          value={prompt}
          onChange={(event) => setPrompt(event.target.value.slice(0, MAX_PROMPT_LENGTH))}
          maxLength={MAX_PROMPT_LENGTH}
          rows={3}
          placeholder="e.g. a minimalist red coffee mug on a wooden table, studio light"
          disabled={disabled || pending}
        />
        <span className="cm-ai-panel__counter">
          {prompt.length}/{MAX_PROMPT_LENGTH}
        </span>
      </div>

      <Button variant="outline" size="sm" onClick={runGeneration} disabled={!canGenerate}>
        {pending ? 'Generating…' : 'Generate image'}
      </Button>

      {pending && (
        <p className="cm-studio__hint" role="status">
          {GENERATING_HINT}
        </p>
      )}

      {error && (
        <div className="cm-ai-panel__notice cm-ai-panel__notice--error" role="alert">
          <p>{error}</p>
          <p className="cm-ai-panel__notice-sub">
            While the provider is unavailable you can use one of these prepared demo samples
            (they are not AI-generated).
          </p>
        </div>
      )}

      {result && (
        <div className="cm-ai-panel__result">
          <div className="cm-ai-panel__preview">
            <img src={result.url} alt={result.isSample ? 'Demo sample preview' : 'Generated image preview'} />
            <span className={`cm-ai-panel__tag ${result.isSample ? 'is-sample' : ''}`}>
              {result.isSample ? 'Demo sample — not AI-generated' : 'AI generated'}
            </span>
          </div>
          {urlTooLong && (
            <p className="cm-field__error" role="alert">
              This image link exceeds the {maxUrlLength.toLocaleString()} character storage limit. Shorten the
              prompt and regenerate, or pick a demo sample.
            </p>
          )}
          {applied && !urlTooLong && (
            <p className="cm-ai-panel__applied" role="status">
              Applied — review it above, then save to keep it.
            </p>
          )}
          <div className="cm-ai-panel__actions">
            <Button
              variant="primary"
              size="sm"
              onClick={handleApprove}
              disabled={pending || urlTooLong}
            >
              {approveLabel}
            </Button>
            {!result.isSample && (
              <Button variant="ghost" size="sm" onClick={runGeneration} disabled={pending}>
                {pending ? 'Generating…' : 'Regenerate'}
              </Button>
            )}
            <Button variant="ghost" size="sm" onClick={handleDiscard} disabled={pending}>
              Discard
            </Button>
          </div>
        </div>
      )}

      {(error || result?.isSample) && (
        <div className="cm-ai-panel__samples">
          <p className="cm-ai-panel__samples-title">Demo samples (bundled offline, not AI-generated)</p>
          <div className="cm-ai-panel__samples-grid">
            {DEMO_SAMPLES.map((sample) => (
              <button
                key={sample.id}
                type="button"
                className={`cm-ai-panel__sample ${result?.url === sample.url ? 'is-selected' : ''}`}
                onClick={() => handleSamplePick(sample)}
                disabled={pending}
                aria-pressed={result?.url === sample.url}
              >
                <img src={sample.url} alt={`Demo sample: ${sample.name}`} />
                <span>{sample.name}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default AiImagePanel;
