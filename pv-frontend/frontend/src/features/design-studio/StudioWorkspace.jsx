import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ArrowLeft, Box, CheckCircle2, Folder, Maximize2, Save, Square, TriangleAlert, ZoomIn, ZoomOut } from 'lucide-react'
import { Button, Dialog, Spinner, Tooltip } from '../../components/ui/index.js'
import ErrorBoundary from '../../components/feedback/ErrorBoundary.jsx'
import ProductMockup from '../../components/products/ProductMockup.jsx'
import ToolsPanel from './ToolsPanel.jsx'
import PropertiesPanel from './PropertiesPanel.jsx'
import ReviewDialog from './ReviewDialog.jsx'
import { useFabricEditor } from './useFabricEditor.js'
import { CATEGORIES, STAGE, getCategory } from './categoryConfig.js'
import { buildDesignPayload } from './payload.js'
import { renderJsonToDataUrl } from './renderArtwork.js'
import { designService } from '../../services/designService.js'
import { useToast } from '../../hooks/useToast.js'
import { useCart } from '../../hooks/useCart.js'
import { toApiError } from '../../utils/apiError.js'
import { isWebGLAvailable } from '../../utils/webgl.js'
import { EASE_OUT } from '../../motion/presets.js'

const Product3DPreview = lazy(() => import('./Product3DPreview.jsx'))
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v))

export default function StudioWorkspace({ meta: initialMeta, initialSides, designId: initialDesignId, aiImage }) {
  const navigate = useNavigate()
  const toast = useToast()
  const { addItem } = useCart()
  const category = getCategory(initialMeta.category) ?? CATEGORIES[0]
  const area = category.printArea

  const hostRef = useRef(null)
  const wrapRef = useRef(null)
  const commandsRef = useRef(null)
  const aiAdded = useRef(false)
  const stageRef = useRef(null)

  const [meta, setMeta] = useState(initialMeta)
  const [name, setName] = useState(initialMeta.name || 'Untitled design')
  const [designId, setDesignId] = useState(initialDesignId)
  const [dirty, setDirty] = useState(false)
  const [saveStatus, setSaveStatus] = useState({ state: 'idle', at: null, error: null })
  const [viewMode, setViewMode] = useState('2d')
  const [zoomMode, setZoomMode] = useState('fit')
  const [zoomFactor, setZoomFactor] = useState(1)
  const [fitZoom, setFitZoom] = useState(0.7)
  const [mobileTab, setMobileTab] = useState('canvas')
  const [reviewOpen, setReviewOpen] = useState(false)
  const [reviewBusy, setReviewBusy] = useState(false)
  const [leaveTarget, setLeaveTarget] = useState(null)
  const [art3d, setArt3d] = useState({ front: null, back: null })

  const editor = useFabricEditor({ hostRef, width: area.w, height: area.h, initialSides, onChange: () => setDirty(true) })
  const { setZoom, getSidesJson, revision, ready } = editor
  const zoom = zoomMode === 'fit' ? fitZoom : zoomFactor
  const webgl = useMemo(() => isWebGLAvailable(), [])
  const can3D = category.has3D

  // Fit the stage to the available space.
  useEffect(() => {
    const el = wrapRef.current
    if (!el || typeof ResizeObserver === 'undefined') return undefined
    const measure = () => {
      const w = el.clientWidth - 32
      const h = el.clientHeight - 32
      if (w > 0 && h > 0) setFitZoom(clamp(Math.min(w / STAGE.w, h / STAGE.h), 0.25, 1.5))
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  useEffect(() => { if (ready) setZoom(zoom) }, [ready, zoom, setZoom])

  // Hand a generated image (AI workflow) to the front side exactly once.
  useEffect(() => {
    if (ready && aiImage?.src && !aiAdded.current) {
      aiAdded.current = true
      editor.addImage(aiImage.src).catch(() => toast.error('The generated image could not be placed on the canvas.'))
    }
  }, [ready, aiImage, editor, toast])

  // Re-render artwork textures for the 3D view after edits settle.
  useEffect(() => {
    if (viewMode !== '3d' || !ready) return undefined
    let cancelled = false
    const t = setTimeout(async () => {
      try {
        const sides = getSidesJson()
        const dims = { width: area.w, height: area.h, multiplier: 2 }
        const [front, back] = await Promise.all([renderJsonToDataUrl(sides.front, dims), renderJsonToDataUrl(sides.back, dims)])
        if (!cancelled) setArt3d({ front, back })
      } catch {
        if (!cancelled) toast.error('The 3D artwork textures could not be generated.')
      }
    }, 300)
    return () => { cancelled = true; clearTimeout(t) }
  }, [viewMode, ready, revision, getSidesJson, area.w, area.h, toast])

  useEffect(() => {
    if (!dirty) return undefined
    const handler = (e) => { e.preventDefault(); e.returnValue = '' }
    window.addEventListener('beforeunload', handler)
    return () => window.removeEventListener('beforeunload', handler)
  }, [dirty])

  const save = useCallback(async () => {
    setSaveStatus({ state: 'saving', at: null, error: null })
    try {
      const sides = getSidesJson()
      let thumbnail = null
      try { thumbnail = await renderJsonToDataUrl(sides.front, { width: area.w, height: area.h, multiplier: 1 }) } catch { /* thumbnail is optional */ }
      const payload = buildDesignPayload({ name, meta, sides, dims: { width: area.w, height: area.h }, thumbnail })
      let id = designId
      if (designId) {
        await designService.update(designId, payload)
      } else {
        const created = await designService.create(payload)
        id = created?.id ?? null
        if (id != null) {
          setDesignId(id)
          navigate(`/studio/editor?designId=${encodeURIComponent(id)}`, { replace: true })
        }
      }
      setDirty(false)
      setSaveStatus({ state: 'saved', at: new Date(), error: null })
      toast.success('Design saved.')
      return { ok: true, id }
    } catch (e) {
      const err = toApiError(e)
      setSaveStatus({ state: 'error', at: null, error: err.message })
      toast.error(err.message)
      return { ok: false, id: null }
    }
  }, [getSidesJson, area.w, area.h, name, meta, designId, navigate, toast])

  const requestLeave = (path) => { if (dirty) setLeaveTarget(path); else navigate(path) }

  const addToCart = async () => {
    setReviewBusy(true)
    const r = await save()
    if (r.ok && r.id != null) {
      const added = await addItem({ productId: meta.productId, variantId: meta.variantId, designId: r.id, quantity: 1 })
      if (added) navigate('/cart')
    } else if (r.ok) {
      toast.error('The server did not return a design id, so the design cannot be added to the cart.')
    }
    setReviewBusy(false)
  }

  // Flip the print stage whenever the side changes (also plays once when the editor opens).
  useEffect(() => {
    const el = stageRef.current
    if (!el || typeof el.animate !== 'function') return
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return
    el.animate(
      [{ transform: 'perspective(1200px) rotateY(-75deg) scale(0.94)', opacity: 0.2 }, { transform: 'perspective(1200px) rotateY(0deg) scale(1)', opacity: 1 }],
      { duration: 520, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' },
    )
  }, [editor.side])

  const onKeyDown = (e) => {
    const t = e.target
    if (t instanceof HTMLElement && (['INPUT', 'TEXTAREA', 'SELECT'].includes(t.tagName) || t.isContentEditable)) return
    const mod = e.ctrlKey || e.metaKey
    if ((e.key === 'Delete' || e.key === 'Backspace') && editor.selection) { e.preventDefault(); editor.removeSelected() }
    else if (mod && e.key.toLowerCase() === 'z') { e.preventDefault(); if (e.shiftKey) editor.redo(); else editor.undo() }
    else if (mod && e.key.toLowerCase() === 'y') { e.preventDefault(); editor.redo() }
  }

  const changeColor = (value) => { setMeta((m) => ({ ...m, productColor: value })); setDirty(true) }
  const stepZoom = (delta) => { setZoomFactor(clamp(zoom + delta, 0.25, 1.8)); setZoomMode('manual') }

  const statusText = saveStatus.state === 'saving' ? 'Saving…'
    : saveStatus.state === 'error' ? 'Save failed'
      : dirty ? 'Unsaved changes'
        : saveStatus.state === 'saved' ? `Saved ${saveStatus.at.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
          : designId ? 'All changes saved' : 'Not saved yet'

  const sides = category.hasBack ? ['front', 'back'] : ['front']
  const show = (tab) => `pv-studio__panel ${mobileTab === tab ? 'is-active' : ''}`

  return (
    <div className="pv-studio" onKeyDown={onKeyDown}>
      <motion.header className="pv-studio__header" initial={{ y: -60, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 0.5, ease: EASE_OUT }}>
        <Button variant="ghost" size="sm" leftIcon={<ArrowLeft size={16} aria-hidden="true" />} onClick={() => requestLeave('/studio')}>Back</Button>
        <div className="pv-studio__name">
          <label className="pv-sr-only" htmlFor="design-name">Design name</label>
          <input id="design-name" className="pv-input pv-input--sm" value={name} maxLength={80} onChange={(e) => { setName(e.target.value); setDirty(true) }} />
          <span className="pv-hint pv-studio__ctx">{meta.productName || category.label}{meta.variantLabel ? ` · ${meta.variantLabel}` : ''}</span>
        </div>
        <span key={saveStatus.state} className={`pv-save-status pv-save-status--${saveStatus.state}`} role="status" aria-live="polite">
          {saveStatus.state === 'error' ? <TriangleAlert size={14} aria-hidden="true" /> : !dirty && saveStatus.state === 'saved' ? <CheckCircle2 size={14} aria-hidden="true" /> : null}
          {statusText}
        </span>
        <div className="pv-row" style={{ marginLeft: 'auto', gap: 'var(--space-2)' }}>
          <Button variant="ghost" size="sm" leftIcon={<Folder size={16} aria-hidden="true" />} onClick={() => requestLeave('/my-designs')}>My designs</Button>
          <Button variant="secondary" size="sm" leftIcon={<Save size={16} aria-hidden="true" />} loading={saveStatus.state === 'saving'} onClick={save}>Save</Button>
          <Button size="sm" disabled={!ready} onClick={() => setReviewOpen(true)}>Finish and review</Button>
        </div>
      </motion.header>

      <div className="pv-studio__body">
        <motion.aside className={show('tools')} aria-label="Design tools" initial={{ opacity: 0, x: -50 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.6, ease: EASE_OUT, delay: 0.1 }}><ToolsPanel editor={editor} /></motion.aside>

        <section className={`pv-studio__center ${mobileTab === 'canvas' ? 'is-active' : ''}`} aria-label="Canvas">
          <div className="pv-studio__toolbar">
            {category.hasBack && (
              <div className="pv-seg" role="group" aria-label="Design side">
                {sides.map((s) => (
                  <button key={s} type="button" className="pv-seg__btn" aria-pressed={editor.side === s} onClick={() => editor.switchSide(s)} disabled={!ready}>{s === 'front' ? 'Front' : 'Back'}</button>
                ))}
              </div>
            )}
            <div className="pv-seg" role="group" aria-label="Preview mode">
              <button type="button" className="pv-seg__btn" aria-pressed={viewMode === '2d'} onClick={() => setViewMode('2d')}><Square size={14} aria-hidden="true" /> 2D</button>
              {can3D ? (
                <button type="button" className="pv-seg__btn" aria-pressed={viewMode === '3d'} onClick={() => setViewMode('3d')}><Box size={14} aria-hidden="true" /> 3D</button>
              ) : (
                <Tooltip text="3D preview is not available for this product">
                  <button type="button" className="pv-seg__btn" disabled aria-disabled="true"><Box size={14} aria-hidden="true" /> 3D</button>
                </Tooltip>
              )}
            </div>
            {viewMode === '2d' ? (
              <div className="pv-row" style={{ gap: 'var(--space-1)', marginLeft: 'auto' }}>
                <button type="button" className="pv-icon-btn" aria-label="Zoom out" onClick={() => stepZoom(-0.1)}><ZoomOut size={16} aria-hidden="true" /></button>
                <span className="pv-hint" aria-live="polite" style={{ minWidth: '3ch', textAlign: 'center' }}>{Math.round(zoom * 100)}%</span>
                <button type="button" className="pv-icon-btn" aria-label="Zoom in" onClick={() => stepZoom(0.1)}><ZoomIn size={16} aria-hidden="true" /></button>
                <button type="button" className="pv-icon-btn" aria-label="Fit to screen" onClick={() => setZoomMode('fit')}><Maximize2 size={16} aria-hidden="true" /></button>
              </div>
            ) : (
              <div className="pv-row" style={{ gap: 'var(--space-1)', marginLeft: 'auto' }}>
                <Button variant="secondary" size="sm" onClick={() => commandsRef.current?.front()}>Front</Button>
                <Button variant="secondary" size="sm" onClick={() => commandsRef.current?.back()}>Back</Button>
                <button type="button" className="pv-icon-btn" aria-label="Zoom out 3D view" onClick={() => commandsRef.current?.zoom(1.15)}><ZoomOut size={16} aria-hidden="true" /></button>
                <button type="button" className="pv-icon-btn" aria-label="Zoom in 3D view" onClick={() => commandsRef.current?.zoom(0.87)}><ZoomIn size={16} aria-hidden="true" /></button>
              </div>
            )}
          </div>

          <div className="pv-studio__stagewrap" ref={wrapRef}>
            <div ref={stageRef} className={`pv-stage ${viewMode === '3d' ? 'is-hidden' : ''}`} style={{ width: STAGE.w * zoom, height: STAGE.h * zoom }}>
              <div className="pv-stage__mock"><ProductMockup category={meta.category} side={editor.side} color={meta.productColor} showGuide /></div>
              <div ref={hostRef} className="pv-stage__canvas" style={{ left: area.x * zoom, top: area.y * zoom, width: area.w * zoom, height: area.h * zoom }} />
              {!ready && <div className="pv-stage__loading"><Spinner size={24} label="Loading canvas" /></div>}
              {ready && editor.layers.length === 0 && (
                <p className="pv-stage__empty">Add text, an image or a shape to start designing the {editor.side}.</p>
              )}
            </div>
            {viewMode === '3d' && (
              <motion.div className="pv-studio__3d" initial={{ opacity: 0, scale: 0.94 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.5, ease: EASE_OUT }}>
                {webgl ? (
                  <ErrorBoundary fallback={<p className="pv-alert pv-alert--error" role="alert">The 3D preview failed to start. Your 2D artwork is unaffected.</p>}>
                    <Suspense fallback={<div className="pv-stage__loading"><Spinner size={26} label="Loading 3D preview" /></div>}>
                      <Product3DPreview color={meta.productColor} frontUrl={art3d.front} backUrl={art3d.back} commandsRef={commandsRef} />
                    </Suspense>
                  </ErrorBoundary>
                ) : (
                  <p className="pv-alert pv-alert--info">WebGL is not available in this browser, so the 3D preview is disabled. 2D editing still works.</p>
                )}
                <p className="pv-hint pv-studio__3d-note">Procedural T-shirt model. Drag to rotate, scroll to zoom.</p>
              </motion.div>
            )}
          </div>
        </section>

        <motion.aside className={show('props')} aria-label="Properties" initial={{ opacity: 0, x: 50 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.6, ease: EASE_OUT, delay: 0.2 }}>
          <PropertiesPanel editor={editor} meta={meta} category={category} onColor={changeColor} />
        </motion.aside>
      </div>

      <nav className="pv-studio__tabs" aria-label="Studio panels">
        {[['tools', 'Tools'], ['canvas', 'Canvas'], ['props', 'Properties']].map(([key, label]) => (
          <button key={key} type="button" aria-pressed={mobileTab === key} onClick={() => setMobileTab(key)}>{label}</button>
        ))}
      </nav>

      <ReviewDialog open={reviewOpen} onClose={() => setReviewOpen(false)} name={name} meta={meta} category={category} getSides={getSidesJson} onAddToCart={addToCart} busy={reviewBusy} />

      <Dialog
        open={leaveTarget !== null}
        onClose={() => setLeaveTarget(null)}
        title="Leave without saving?"
        description="You have unsaved changes in this design."
        footer={
          <>
            <Button variant="ghost" onClick={() => setLeaveTarget(null)}>Stay</Button>
            <Button variant="danger" onClick={() => { const t = leaveTarget; setDirty(false); setLeaveTarget(null); navigate(t) }}>Leave without saving</Button>
            <Button onClick={async () => { const r = await save(); if (r.ok) { const t = leaveTarget; setLeaveTarget(null); navigate(t) } }}>Save and leave</Button>
          </>
        }
      >
        <p className="pv-muted" style={{ margin: 0 }}>Your artwork on both sides will be lost if you leave now.</p>
      </Dialog>
    </div>
  )
}
