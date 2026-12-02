/**
 * PropertiesPanel
 * Right sidebar of the Design Studio.
 * Shows: product colour, selected variant info, layer list.
 */
import { ChevronUp, ChevronDown, Eye, EyeOff } from 'lucide-react'

export default function PropertiesPanel({ editor, meta, category, onColor }) {
  const { layers = [], selection, moveUp, moveDown, toggleVisibility } = editor

  return (
    <div>
      {/* Garment colour */}
      <div className="pv-studio-section">
        <div className="pv-studio-section-title">Garment colour</div>
        <div className="pv-color-palette" style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-2)' }}>
          {category.colors.map((c) => (
            <button
              key={c}
              className={`pv-swatch${meta.productColor === c ? ' active' : ''}`}
              style={{ background: c, border: c === '#ffffff' || c === '#f8fafc' ? '1.5px solid var(--border)' : 'none' }}
              title={c}
              onClick={() => onColor(c)}
              aria-label={`Select colour ${c}`}
              aria-pressed={meta.productColor === c}
            />
          ))}
        </div>
        <div className="pv-row" style={{ marginTop: 'var(--space-3)', gap: 'var(--space-2)' }}>
          <span className="pv-muted">Custom</span>
          <input type="color" value={meta.productColor ?? '#ffffff'} style={{ width: 32, height: 28, padding: 2, border: '1.5px solid var(--border)', borderRadius: 'var(--radius-sm)', cursor: 'pointer' }}
            onChange={(e) => onColor(e.target.value)} aria-label="Custom colour picker" />
        </div>
      </div>

      {/* Variant summary */}
      {meta.variantLabel && (
        <div className="pv-studio-section">
          <div className="pv-studio-section-title">Selected variant</div>
          <p style={{ fontSize: 'var(--fs-xs)', color: 'var(--text-muted)' }}>{meta.variantLabel}</p>
        </div>
      )}

      {/* Layers */}
      <div className="pv-studio-section">
        <div className="pv-studio-section-title">Layers ({editor.side})</div>
        {layers.length === 0 ? (
          <p style={{ fontSize: 'var(--fs-xs)', color: 'var(--text-subtle)' }}>No objects yet.</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            {[...layers].reverse().map((layer, i) => {
              const isSelected = selection?.id === layer.id
              return (
                <div key={layer.id ?? i}
                  style={{
                    display: 'flex', alignItems: 'center', gap: 'var(--space-2)',
                    padding: '4px 6px', borderRadius: 'var(--radius-sm)',
                    background: isSelected ? 'var(--primary-soft)' : 'transparent',
                    fontSize: 'var(--fs-xs)', cursor: 'pointer',
                  }}
                  onClick={() => editor.selectLayer(layer.id)}
                >
                  <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', color: 'var(--text)' }}>
                    {layer.type === 'i-text' || layer.type === 'text' ? `"${layer.text?.slice(0, 20) ?? 'Text'}"` : layer.type ?? 'Object'}
                  </span>
                  <button type="button" className="pv-icon-btn" style={{ width: 20, height: 20 }}
                    onClick={(e) => { e.stopPropagation(); toggleVisibility?.(layer.id) }}
                    title={layer.visible !== false ? 'Hide' : 'Show'}>
                    {layer.visible !== false ? <Eye size={11} /> : <EyeOff size={11} />}
                  </button>
                  <button type="button" className="pv-icon-btn" style={{ width: 20, height: 20 }}
                    onClick={(e) => { e.stopPropagation(); moveUp?.(layer.id) }} title="Move up">
                    <ChevronUp size={11} />
                  </button>
                  <button type="button" className="pv-icon-btn" style={{ width: 20, height: 20 }}
                    onClick={(e) => { e.stopPropagation(); moveDown?.(layer.id) }} title="Move down">
                    <ChevronDown size={11} />
                  </button>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
