import { useState } from 'react';
import { AI_QUESTIONNAIRE, STUDIO_COLORS, STUDIO_SIZES, formatStudioPrice } from '../../data/studioCatalog';
import { ProductSilhouette } from './ProductSilhouettes';
import ProductPreview3D from './ProductPreview3D';
import Button from '../common/Button';
import './AIStudioWizard.css';

export function AIStudioWizard({
  product,
  selectedType,
  onOpenInManualStudio,
  onSaveDesign,
  onOrderDesign,
  onBackToSelection,
}) {
  // Questionnaire state
  const [selectedStyle, setSelectedStyle] = useState(AI_QUESTIONNAIRE.styles[0].id);
  const [selectedTheme, setSelectedTheme] = useState(AI_QUESTIONNAIRE.themes[0].id);
  const [selectedPalette, setSelectedPalette] = useState(AI_QUESTIONNAIRE.palettes[0].id);
  const [selectedPlacement, setSelectedPlacement] = useState('front-center');
  const [userPrompt, setUserPrompt] = useState('');
  
  // Customization state
  const [productColor, setProductColor] = useState(selectedType?.defaultColor || '#111827');
  const [productSize, setProductSize] = useState('L');
  const [previewMode, setPreviewMode] = useState('2d'); // '2d' or '3d'
  const [saveName, setSaveName] = useState('');
  const [saveError, setSaveError] = useState('');
  const [previewSide, setPreviewSide] = useState('front');
  
  // Generation state
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedResult, setGeneratedResult] = useState(null);
  const [generationStep, setGenerationStep] = useState(1); // 1 = questions, 2 = result

  const activeStyleObj = AI_QUESTIONNAIRE.styles.find((s) => s.id === selectedStyle);
  const activePaletteObj = AI_QUESTIONNAIRE.palettes.find((p) => p.id === selectedPalette);

  const handleRandomizePrompt = () => {
    const randomStyle = AI_QUESTIONNAIRE.styles[Math.floor(Math.random() * AI_QUESTIONNAIRE.styles.length)];
    setSelectedStyle(randomStyle.id);
    setUserPrompt(randomStyle.example);
  };

  const handleGenerate = async () => {
    setIsGenerating(true);

    const promptText = userPrompt.trim() || activeStyleObj?.example || 'Futuristic cyber graphic';
    const chosenColors = activePaletteObj?.colors || ['#00F0FF', '#FF0055'];

    // Generate high quality SVG data URL representing the user's answers
    const svgGraphic = `
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 500 500" width="500" height="500">
        <defs>
          <linearGradient id="aiGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="${chosenColors[0]}" />
            <stop offset="50%" stop-color="${chosenColors[1] || chosenColors[0]}" />
            <stop offset="100%" stop-color="${chosenColors[2] || chosenColors[0]}" />
          </linearGradient>
          <filter id="aiGlow">
            <feGaussianBlur stdDeviation="6" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>
        <rect width="500" height="500" fill="transparent" />
        <g transform="translate(250,250)" filter="url(#aiGlow)">
          <circle r="180" fill="none" stroke="url(#aiGrad)" stroke-width="4" stroke-dasharray="10,5" />
          <polygon points="0,-130 115,70 -115,70" fill="none" stroke="url(#aiGrad)" stroke-width="6" opacity="0.85" />
          <polygon points="0,130 115,-70 -115,-70" fill="none" stroke="url(#aiGrad)" stroke-width="6" opacity="0.85" />
          <circle r="75" fill="url(#aiGrad)" opacity="0.9" />
          <text x="0" y="5" font-family="system-ui, sans-serif" font-size="28" font-weight="900" fill="#ffffff" text-anchor="middle" letter-spacing="3">
            ${activeStyleObj?.name?.split(' ')[0]?.toUpperCase() || 'STUDIO'}
          </text>
          <text x="0" y="32" font-family="system-ui, sans-serif" font-size="14" font-weight="700" fill="#ffffff" text-anchor="middle" opacity="0.9">
            EDITION · ${selectedTheme?.toUpperCase()}
          </text>
        </g>
        <text x="250" y="460" font-family="system-ui, sans-serif" font-size="16" font-weight="600" fill="${chosenColors[0]}" text-anchor="middle" letter-spacing="2">
          ${promptText.length > 36 ? promptText.substring(0, 34) + '...' : promptText.toUpperCase()}
        </text>
      </svg>
    `;

    const dataUrl = `data:image/svg+xml;utf8,${encodeURIComponent(svgGraphic)}`;

    // Simulate generation with realistic timing
    await new Promise((r) => setTimeout(r, 1200));

    setGeneratedResult({
      imageUrl: dataUrl,
      prompt: promptText,
      style: activeStyleObj?.name,
      theme: selectedTheme,
      palette: activePaletteObj?.name,
      placement: selectedPlacement,
    });

    setIsGenerating(false);
    setPreviewSide(selectedPlacement === 'back-graphic' ? 'back' : 'front');
    setGenerationStep(2);
  };

  return (
    <div className="ai-studio-wizard">
      {/* Top Banner / Breadcrumb */}
      <div className="ai-wizard-header">
        <div className="ai-wizard-title-group">
          <Button variant="ghost" size="sm" onClick={onBackToSelection}>
            ← Setup
          </Button>
          <h1>Guided artwork</h1>
          <p className="ai-wizard-subtitle">
            Build a starter graphic for your {selectedType.name.toLowerCase()} using presets.
          </p>
        </div>

        {generationStep === 2 && (
          <div className="ai-wizard-header-actions">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setGenerationStep(1)}
            >
              Edit options
            </Button>
          </div>
        )}
      </div>

      {generationStep === 1 ? (
        /* ================= STEP 1: BUNCH OF QUESTIONS ================= */
        <div className="ai-questions-container">
          {/* Question 1: Style / Vibe */}
          <section className="ai-question-card ai-style-question">
            <div className="ai-question-title">
              <span className="step-badge">1</span>
              <div>
                <h2>Style</h2>
              </div>
            </div>
            <div className="ai-style-grid">
              {AI_QUESTIONNAIRE.styles.map((style) => (
                <button
                  key={style.id}
                  type="button"
                  aria-pressed={selectedStyle === style.id}
                  className={`ai-style-pill ${selectedStyle === style.id ? 'is-selected' : ''}`}
                  onClick={() => {
                    setSelectedStyle(style.id);
                    if (!userPrompt) setUserPrompt(style.example);
                  }}
                >
                  <span className="style-icon">{style.icon}</span>
                  <span className="style-info">
                    <span className="style-name">{style.name}</span>
                    <span className="style-desc">{style.description}</span>
                  </span>
                </button>
              ))}
            </div>
          </section>

          {/* Question 2: Theme / Occasion */}
          <section className="ai-question-card">
            <div className="ai-question-title">
              <span className="step-badge">2</span>
              <div>
                <h2>Theme</h2>
              </div>
            </div>
            <div className="ai-chips-row">
              {AI_QUESTIONNAIRE.themes.map((theme) => (
                <button
                  key={theme.id}
                  type="button"
                  aria-pressed={selectedTheme === theme.id}
                  className={`ai-chip ${selectedTheme === theme.id ? 'is-active' : ''}`}
                  onClick={() => setSelectedTheme(theme.id)}
                >
                  <span>{theme.icon}</span>
                  <span>{theme.label}</span>
                </button>
              ))}
            </div>
          </section>

          {/* Question 3: Color Palette */}
          <section className="ai-question-card">
            <div className="ai-question-title">
              <span className="step-badge">3</span>
              <div>
                <h2>Color palette</h2>
              </div>
            </div>
            <div className="ai-palettes-grid">
              {AI_QUESTIONNAIRE.palettes.map((palette) => (
                <button
                  key={palette.id}
                  type="button"
                  aria-pressed={selectedPalette === palette.id}
                  className={`ai-palette-box ${selectedPalette === palette.id ? 'is-selected' : ''}`}
                  onClick={() => setSelectedPalette(palette.id)}
                >
                  <span className="palette-colors">
                    {palette.colors.map((c, i) => (
                      <span key={i} className="palette-swatch" style={{ backgroundColor: c }} />
                    ))}
                  </span>
                  <span className="palette-name">{palette.name}</span>
                </button>
              ))}
            </div>
          </section>

          {/* Question 4: Placement */}
          <section className="ai-question-card">
            <div className="ai-question-title">
              <span className="step-badge">4</span>
              <div>
                <h2>Print placement</h2>
              </div>
            </div>
            <div className="ai-chips-row">
              {AI_QUESTIONNAIRE.placements.map((plc) => (
                <button
                  key={plc.id}
                  type="button"
                  aria-pressed={selectedPlacement === plc.id}
                  className={`ai-chip ${selectedPlacement === plc.id ? 'is-active' : ''}`}
                  onClick={() => setSelectedPlacement(plc.id)}
                >
                  <span>{plc.icon}</span>
                  <span>{plc.label}</span>
                </button>
              ))}
            </div>
          </section>

          {/* Question 5: Custom Prompt */}
          <section className="ai-question-card">
            <div className="ai-question-title">
              <span className="step-badge">5</span>
              <div>
                <h2>Custom lettering</h2>
                <p>Optional. The graphic shows the first 36 characters.</p>
              </div>
            </div>
            <div className="ai-prompt-box">
              <textarea
                className="ai-prompt-input"
                aria-label="Custom lettering"
                maxLength={500}
                rows={3}
                placeholder={`e.g. ${activeStyleObj?.example || 'A cybernetic dragon wrapped around a glowing moon'}`}
                value={userPrompt}
                onChange={(e) => setUserPrompt(e.target.value)}
              />
              <div className="ai-prompt-actions">
                <button
                  type="button"
                  className="ai-suggestion-btn"
                  onClick={handleRandomizePrompt}
                >
                  Use a random preset
                </button>
                <span className="ai-prompt-chars">{userPrompt.length} / 500</span>
              </div>
            </div>
          </section>

          {/* Generate Button */}
          <div className="ai-submit-bar">
            <Button
              variant="primary"
              size="lg"
              className="ai-generate-btn"
              disabled={isGenerating}
              onClick={handleGenerate}
            >
              {isGenerating ? (
                <>
                  <span className="spinner-dot" />
                  Creating preview…
                </>
              ) : (
                'Preview graphic →'
              )}
            </Button>
          </div>
        </div>
      ) : (
        /* ================= STEP 2: PREVIEW & ACTION ================= */
        <div className="ai-result-workspace">
          {/* Left Canvas Preview (2D / 3D Toggle) */}
          <div className="ai-result-preview-card">
            <div className="preview-mode-bar">
              <span className="preview-label">Mockup</span>
              <div className="mode-toggle-group" role="group" aria-label="Preview mode">
                <button
                  type="button"
                  className={`mode-btn ${previewMode === '2d' ? 'is-active' : ''}`}
                  aria-pressed={previewMode === '2d'}
                  onClick={() => setPreviewMode('2d')}
                >
                  2D
                </button>
                <button
                  type="button"
                  className={`mode-btn ${previewMode === '3d' ? 'is-active' : ''}`}
                  aria-pressed={previewMode === '3d'}
                  onClick={() => setPreviewMode('3d')}
                >
                  3D
                </button>
              </div>
            </div>

            {previewMode === '2d' && (
              <div className="ai-side-toggle" role="group" aria-label="Product side">
                {['front', 'back'].map(side => (
                  <button
                    key={side}
                    type="button"
                    className={`mode-btn ${previewSide === side ? 'is-active' : ''}`}
                    aria-pressed={previewSide === side}
                    onClick={() => setPreviewSide(side)}
                  >
                    {side === 'front' ? 'Front' : 'Back'}
                  </button>
                ))}
              </div>
            )}

            <div className="ai-preview-viewport">
              {previewMode === '2d' ? (
                <div className="ai-2d-canvas-wrap">
                  <ProductSilhouette
                    categoryId={product.id}
                    typeId={selectedType.silhouette || selectedType.id}
                    color={productColor}
                    placement={previewSide}
                    className="ai-silhouette-bg"
                  />
                  {generatedResult?.imageUrl &&
                    previewSide === (selectedPlacement === 'back-graphic' ? 'back' : 'front') && (
                    <div
                      className={`ai-decal-overlay placement-${selectedPlacement}`}
                    >
                      <img
                        src={generatedResult.imageUrl}
                        alt="Starter graphic"
                        className="ai-decal-img"
                      />
                    </div>
                  )}
                </div>
              ) : (
                <div className="ai-3d-canvas-wrap">
                  <ProductPreview3D
                    categoryId={product.id}
                    artworkUrl={generatedResult?.imageUrl}
                    hasArtwork={true}
                    placement={selectedPlacement === 'back-graphic' ? 'back' : 'front'}
                    artworkPlacement={selectedPlacement}
                    productName={product.name}
                    productColor={productColor}
                    colorHex={productColor}
                  />
                </div>
              )}
            </div>

            {previewMode === '3d' && <div className="ai-preview-hint">Drag or swipe to rotate.</div>}
          </div>

          {/* Right Customization & Next Actions */}
          <div className="ai-result-control-card">
            <div className="result-header">
              <h2>Customize your mockup</h2>
              <span className="ai-badge">{generatedResult?.style}</span>
            </div>

            {/* Prompt details */}
            <div className="result-prompt-summary">
              <p><strong>Lettering:</strong> {generatedResult?.prompt}</p>
              <div className="result-tags">
                <span className="tag">Theme: {generatedResult?.theme}</span>
                <span className="tag">Placement: {selectedPlacement}</span>
              </div>
            </div>

            {/* Garment Color Selection */}
            <div className="result-field-group">
              <label>Product color</label>
              <div className="color-swatches-grid" role="group" aria-label="Product color">
                {STUDIO_COLORS.map((c) => (
                  <button
                    key={c.hex}
                    type="button"
                    title={c.name}
                    aria-label={c.name}
                    aria-pressed={productColor === c.hex}
                    className={`color-swatch-circle ${productColor === c.hex ? 'is-selected' : ''}`}
                    style={{ backgroundColor: c.hex }}
                    onClick={() => setProductColor(c.hex)}
                  />
                ))}
              </div>
            </div>

            {/* Size Selection */}
            <div className="result-field-group">
              <label>Size</label>
              <div className="size-buttons-row" role="group" aria-label="Size">
                {STUDIO_SIZES.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    aria-pressed={productSize === s.id}
                    className={`size-btn ${productSize === s.id ? 'is-selected' : ''}`}
                    onClick={() => setProductSize(s.id)}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Price Preview */}
            <div className="result-price-box">
              <div className="price-item">
                <span>{selectedType.name}</span>
                <span>{formatStudioPrice(selectedType.basePrice, selectedType.currency)}</span>
              </div>
              <div className="price-item">
                <span>Custom print</span>
                <span className="free-badge">Included</span>
              </div>
              <div className="price-total">
                <span>Starting price</span>
                <span>{formatStudioPrice(selectedType.basePrice, selectedType.currency)}</span>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="result-actions-stack">
              <label className="ai-save-name-label" htmlFor="ai-save-name">Name your design before saving</label>
              <input
                id="ai-save-name"
                className="ai-save-name-input"
                value={saveName}
                maxLength={255}
                onChange={event => { setSaveName(event.target.value); setSaveError(''); }}
                placeholder="For example, My streetwear tee"
              />
              {saveError && <p role="alert">{saveError}</p>}
              <Button
                variant="primary"
                size="lg"
                className="btn-block"
                onClick={() =>
                  onOpenInManualStudio({
                    artworkUrl: generatedResult.imageUrl,
                    color: productColor,
                    size: productSize,
                    placement: selectedPlacement,
                    designName: `${activeStyleObj.name} ${product.name}`,
                  })
                }
              >
                Open in manual studio →
              </Button>

              <div className="button-sub-row">
                <Button
                  variant="outline"
                  onClick={() => {
                    if (!saveName.trim()) {
                      setSaveError('Give this design a name before saving.');
                      return;
                    }
                    const error = onSaveDesign({
                      name: saveName.trim(),
                      artworkUrl: generatedResult.imageUrl,
                      color: productColor,
                      size: productSize,
                    });
                    setSaveError(error || '');
                  }}
                >
                  💾 Save Design
                </Button>

                <Button
                  variant="primary"
                  onClick={() =>
                    onOrderDesign({
                      product,
                      selectedType,
                      color: productColor,
                      size: productSize,
                      artworkUrl: generatedResult.imageUrl,
                    })
                  }
                >
                  🛒 Order / Add to Cart
                </Button>
              </div>

              <Button
                variant="ghost"
                size="sm"
                onClick={() => setGenerationStep(1)}
              >
                🔄 Answer Questions Again / Different Style
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
