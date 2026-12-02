/**
 * useFabricEditor
 *
 * Manages two independent Fabric.js canvases (front / back side) with:
 *  - Fabric canvas mounted inside a host <div> via ref (not a <canvas> element)
 *  - undo / redo stacks per side
 *  - serialisation / deserialisation
 *  - layer list, selection, property helpers
 *  - addText, addImage, clear, deleteSelected, setZoom, getSidesJson, revision
 *
 * Usage:
 *   const editor = useFabricEditor({ hostRef, width, height, initialSides, onChange })
 *   // mount:  <div ref={hostRef} style={{ width, height }} />
 */
import { useCallback, useEffect, useRef, useState } from 'react'

const MAX_HISTORY = 30

export function useFabricEditor({ hostRef, width, height, initialSides, onChange }) {
  const fabricRef  = useRef(null)
  const sidesRef   = useRef({ front: initialSides?.front ?? null, back: initialSides?.back ?? null })
  const historyRef = useRef({ front: [], back: [] })
  const redoRef    = useRef({ front: [], back: [] })
  const pauseRef   = useRef(false)
  const revRef     = useRef(0)

  const [side,      setSide]      = useState('front')
  const [canUndo,   setCanUndo]   = useState(false)
  const [canRedo,   setCanRedo]   = useState(false)
  const [ready,     setReady]     = useState(false)
  const [layers,    setLayers]    = useState([])
  const [selection, setSelection] = useState(null)
  const [revision,  setRevision]  = useState(0)

  // ── Serialise ─────────────────────────────────────────────────────────────
  const serialise = useCallback(() => {
    const fc = fabricRef.current
    if (!fc) return null
    return JSON.stringify(fc.toJSON(['data', 'name', 'id']))
  }, [])

  // ── Sync layer list from canvas ───────────────────────────────────────────
  const syncLayers = useCallback(() => {
    const fc = fabricRef.current
    if (!fc) return
    setLayers(fc.getObjects().map((o, i) => ({
      id:      o.id ?? i,
      type:    o.type,
      text:    o.text,
      visible: o.visible !== false,
    })))
  }, [])

  // ── Push history ──────────────────────────────────────────────────────────
  const pushHistory = useCallback((sk) => {
    if (pauseRef.current) return
    const json = serialise()
    if (!json) return
    const hist = historyRef.current[sk]
    if (hist[hist.length - 1] === json) return
    hist.push(json)
    if (hist.length > MAX_HISTORY) hist.shift()
    redoRef.current[sk] = []
    setCanUndo(true); setCanRedo(false)
    revRef.current += 1; setRevision(revRef.current)
    onChange?.()
    syncLayers()
  }, [serialise, syncLayers, onChange])

  // ── Init / destroy Fabric canvas ─────────────────────────────────────────
  useEffect(() => {
    if (!hostRef.current) return
    const sides = sidesRef.current
    const mountedSide = side
    let fc
    ;(async () => {
      const { Canvas } = await import('fabric')

      // Create a <canvas> inside the host div
      const canvas = document.createElement('canvas')
      canvas.width  = width
      canvas.height = height
      // clear old children safely
      while (hostRef.current.firstChild) hostRef.current.removeChild(hostRef.current.firstChild)
      hostRef.current.appendChild(canvas)

      fc = new Canvas(canvas, {
        width, height,
        backgroundColor: 'transparent',
        selection: true,
        preserveObjectStacking: true,
      })
      fabricRef.current = fc

      const sk = 'front'  // always start on front
      const saved = sidesRef.current[sk]
      if (saved) {
        pauseRef.current = true
        await fc.loadFromJSON(saved)
        fc.renderAll()
        pauseRef.current = false
      }

      fc.on('object:added',    () => pushHistory(sk))
      fc.on('object:modified', () => pushHistory(sk))
      fc.on('object:removed',  () => pushHistory(sk))
      fc.on('selection:created',  (e) => setSelection(e.selected?.[0] ?? null))
      fc.on('selection:updated',  (e) => setSelection(e.selected?.[0] ?? null))
      fc.on('selection:cleared',  ()  => setSelection(null))

      syncLayers()
      setReady(true)
    })()

    return () => {
      if (fc) {
        sides[mountedSide] = serialise()
        fc.dispose()
        fabricRef.current = null
        setReady(false)
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [width, height])

  // ── Switch side ───────────────────────────────────────────────────────────
  const switchSide = useCallback(async (newSide) => {
    if (newSide === side) return
    const fc = fabricRef.current
    if (!fc) return
    sidesRef.current[side] = serialise()
    fc.clear()
    const saved = sidesRef.current[newSide]
    if (saved) {
      pauseRef.current = true
      await fc.loadFromJSON(saved)
      fc.renderAll()
      pauseRef.current = false
    }
    setSide(newSide)
    syncLayers()
    setCanUndo((historyRef.current[newSide] ?? []).length > 0)
    setCanRedo((redoRef.current[newSide]    ?? []).length > 0)
  }, [side, serialise, syncLayers])

  // ── Undo ─────────────────────────────────────────────────────────────────
  const undo = useCallback(async () => {
    const hist = historyRef.current[side]
    const redo = redoRef.current[side]
    if (!hist.length) return
    redo.push(hist.pop())
    const target = hist[hist.length - 1]
    const fc = fabricRef.current; if (!fc) return
    pauseRef.current = true
    if (target) await fc.loadFromJSON(target); else fc.clear()
    fc.renderAll(); pauseRef.current = false
    syncLayers(); setCanUndo(hist.length > 0); setCanRedo(true)
  }, [side, syncLayers])

  // ── Redo ─────────────────────────────────────────────────────────────────
  const redo = useCallback(async () => {
    const hist = historyRef.current[side]
    const redoStack = redoRef.current[side]
    if (!redoStack.length) return
    const target = redoStack.pop()
    hist.push(target)
    const fc = fabricRef.current; if (!fc) return
    pauseRef.current = true
    await fc.loadFromJSON(target)
    fc.renderAll(); pauseRef.current = false
    syncLayers(); setCanUndo(true); setCanRedo(redoStack.length > 0)
  }, [side, syncLayers])

  // ── addText ───────────────────────────────────────────────────────────────
  const addText = useCallback(async (text = 'Your text', opts = {}) => {
    const { IText } = await import('fabric')
    const fc = fabricRef.current; if (!fc) return
    const obj = new IText(text, {
      left: width / 2, top: height / 2, originX: 'center', originY: 'center',
      fontSize: 32, fill: '#000000', fontFamily: 'Arial', ...opts,
    })
    fc.add(obj); fc.setActiveObject(obj); fc.renderAll()
  }, [width, height])

  // ── addImage ──────────────────────────────────────────────────────────────
  const addImage = useCallback(async (url) => {
    const { Image } = await import('fabric')
    const fc = fabricRef.current; if (!fc) return
    const img = await Image.fromURL(url, { crossOrigin: 'anonymous' })
    const s = Math.min(200 / img.width, 200 / img.height, 1)
    img.set({ left: width / 2, top: height / 2, originX: 'center', originY: 'center', scaleX: s, scaleY: s })
    fc.add(img); fc.setActiveObject(img); fc.renderAll()
  }, [width, height])

  // ── clear ─────────────────────────────────────────────────────────────────
  const clear = useCallback(() => {
    const fc = fabricRef.current; if (!fc) return
    fc.clear(); fc.renderAll(); syncLayers()
  }, [syncLayers])

  // ── removeSelected ────────────────────────────────────────────────────────
  const removeSelected = useCallback(() => {
    const fc = fabricRef.current; if (!fc) return
    fc.getActiveObjects().forEach((o) => fc.remove(o))
    fc.discardActiveObject(); fc.renderAll(); syncLayers()
  }, [syncLayers])

  // ── setActiveProperty ─────────────────────────────────────────────────────
  const setActiveProperty = useCallback((prop, value) => {
    const fc = fabricRef.current; if (!fc) return
    const active = fc.getActiveObjects()
    active.forEach((o) => o.set(prop, value))
    fc.renderAll()
  }, [])

  // ── toggleTextStyle ───────────────────────────────────────────────────────
  const toggleTextStyle = useCallback((prop, on, off) => {
    const fc = fabricRef.current; if (!fc) return
    const active = fc.getActiveObjects()
    active.forEach((o) => {
      if (o.type === 'i-text' || o.type === 'text') {
        o.set(prop, o[prop] === on ? off : on)
      }
    })
    fc.renderAll()
  }, [])

  // ── selectLayer ───────────────────────────────────────────────────────────
  const selectLayer = useCallback((id) => {
    const fc = fabricRef.current; if (!fc) return
    const obj = fc.getObjects().find((o, i) => (o.id ?? i) === id)
    if (obj) { fc.setActiveObject(obj); fc.renderAll() }
  }, [])

  // ── moveUp / moveDown ────────────────────────────────────────────────────
  const moveUp = useCallback((id) => {
    const fc = fabricRef.current; if (!fc) return
    const obj = fc.getObjects().find((o, i) => (o.id ?? i) === id)
    if (obj) { fc.bringForward(obj); syncLayers() }
  }, [syncLayers])

  const moveDown = useCallback((id) => {
    const fc = fabricRef.current; if (!fc) return
    const obj = fc.getObjects().find((o, i) => (o.id ?? i) === id)
    if (obj) { fc.sendBackwards(obj); syncLayers() }
  }, [syncLayers])

  // ── toggleVisibility ─────────────────────────────────────────────────────
  const toggleVisibility = useCallback((id) => {
    const fc = fabricRef.current; if (!fc) return
    const obj = fc.getObjects().find((o, i) => (o.id ?? i) === id)
    if (obj) { obj.visible = !obj.visible; fc.renderAll(); syncLayers() }
  }, [syncLayers])

  // ── setZoom ───────────────────────────────────────────────────────────────
  const setZoom = useCallback((z) => {
    const fc = fabricRef.current; if (!fc) return
    fc.setZoom(z); fc.setDimensions({ width: width * z, height: height * z })
  }, [width, height])

  // ── getSidesJson ──────────────────────────────────────────────────────────
  const getSidesJson = useCallback(() => {
    sidesRef.current[side] = serialise()
    return { front: sidesRef.current.front, back: sidesRef.current.back }
  }, [side, serialise])

  // ── toDataURL ─────────────────────────────────────────────────────────────
  const toDataURL = useCallback(() => fabricRef.current?.toDataURL({ format: 'png', multiplier: 2 }) ?? null, [])

  // ── loadDesign ────────────────────────────────────────────────────────────
  const loadDesign = useCallback(async ({ front, back }) => {
    sidesRef.current.front = front ?? null
    sidesRef.current.back  = back  ?? null
    const fc = fabricRef.current; if (!fc || !front) return
    pauseRef.current = true
    await fc.loadFromJSON(front)
    fc.renderAll(); pauseRef.current = false; syncLayers()
  }, [syncLayers])

  return {
    side, switchSide,
    canUndo, undo,
    canRedo, redo,
    ready, layers, selection, revision,
    addText, addImage, clear,
    removeSelected, deleteSelected: removeSelected,
    setActiveProperty, toggleTextStyle,
    selectLayer, moveUp, moveDown, toggleVisibility,
    setZoom, getSidesJson, toDataURL, loadDesign,
  }
}
