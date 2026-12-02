/**
 * ToolsPanel
 * Left sidebar of the Design Studio.  All actions go through the `editor`
 * object returned by useFabricEditor.
 */
import { useRef } from 'react'
import { Type, Image as ImageIcon, Undo2, Redo2, Trash2, Bold, Italic } from 'lucide-react'

const FONT_FAMILIES = ['Arial', 'Georgia', 'Courier New', 'Impact', 'Pacifico', 'Montserrat']
const FONT_SIZES    = [14, 18, 24, 32, 48, 64, 96]

export default function ToolsPanel({ editor }) {
  const fileRef = useRef(null)
  const { addText, addImage, deleteSelected, canUndo, undo, canRedo, redo } = editor

  function onFileChange(e) {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = (ev) => addImage(ev.target.result)
    reader.readAsDataURL(file)
    e.target.value = ''
  }

  return (
    <div>
      {/* Undo / Redo */}
      <div className="pv-studio-section">
        <div className="pv-studio-section-title">History</div>
        <div className="pv-tool-row">
          <button className="pv-tool-btn" disabled={!canUndo} onClick={undo} title="Undo (Ctrl+Z)">
            <Undo2 size={14} aria-hidden="true" /> Undo
          </button>
          <button className="pv-tool-btn" disabled={!canRedo} onClick={redo} title="Redo (Ctrl+Y)">
            <Redo2 size={14} aria-hidden="true" /> Redo
          </button>
        </div>
      </div>

      {/* Add elements */}
      <div className="pv-studio-section">
        <div className="pv-studio-section-title">Add</div>
        <div className="pv-tool-row">
          <button className="pv-tool-btn" onClick={() => addText('Your text')} title="Add text">
            <Type size={14} aria-hidden="true" /> Text
          </button>
          <button className="pv-tool-btn" onClick={() => fileRef.current?.click()} title="Upload image">
            <ImageIcon size={14} aria-hidden="true" /> Image
          </button>
          <input ref={fileRef} type="file" accept="image/*" className="pv-sr-only" onChange={onFileChange} aria-label="Upload image file" />
        </div>
      </div>

      {/* Text options — shown when active object is text */}
      <div className="pv-studio-section">
        <div className="pv-studio-section-title">Text style</div>
        <div className="pv-field" style={{ marginBottom: 'var(--space-3)' }}>
          <label className="pv-label" style={{ fontSize: 'var(--fs-xs)' }}>Font</label>
          <select className="pv-select" style={{ fontSize: 'var(--fs-xs)' }}
            onChange={(e) => editor.setActiveProperty('fontFamily', e.target.value)}>
            {FONT_FAMILIES.map((f) => <option key={f} value={f}>{f}</option>)}
          </select>
        </div>
        <div className="pv-field" style={{ marginBottom: 'var(--space-3)' }}>
          <label className="pv-label" style={{ fontSize: 'var(--fs-xs)' }}>Size</label>
          <select className="pv-select" style={{ fontSize: 'var(--fs-xs)' }}
            onChange={(e) => editor.setActiveProperty('fontSize', Number(e.target.value))}>
            {FONT_SIZES.map((s) => <option key={s} value={s}>{s}px</option>)}
          </select>
        </div>
        <div className="pv-tool-row">
          <button className="pv-tool-btn" title="Bold" onClick={() => editor.toggleTextStyle('fontWeight', 'bold', 'normal')}>
            <Bold size={14} aria-hidden="true" />
          </button>
          <button className="pv-tool-btn" title="Italic" onClick={() => editor.toggleTextStyle('fontStyle', 'italic', 'normal')}>
            <Italic size={14} aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Object colour */}
      <div className="pv-studio-section">
        <div className="pv-studio-section-title">Object colour</div>
        <input type="color" defaultValue="#000000" title="Object colour"
          style={{ width: 40, height: 32, padding: 2, border: '1.5px solid var(--border)', borderRadius: 'var(--radius-sm)', cursor: 'pointer' }}
          onChange={(e) => editor.setActiveProperty('fill', e.target.value)} />
      </div>

      {/* Delete selected */}
      <div className="pv-studio-section">
        <button className="pv-tool-btn" style={{ color: 'var(--danger)', borderColor: 'var(--danger-soft)' }}
          onClick={deleteSelected} title="Delete selected (Del)">
          <Trash2 size={14} aria-hidden="true" /> Delete selected
        </button>
      </div>
    </div>
  )
}
