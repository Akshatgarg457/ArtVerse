/**
 * StudioWorkspaceRoute
 *
 * This wrapper sits in the router and:
 *   1. Reads the studio selection from sessionStorage (set by StudioSelectPage).
 *   2. When /studio/edit/:designId, loads the existing design from the backend.
 *   3. Passes the resolved `meta`, `initialSides`, and `designId` to StudioWorkspace.
 *
 * This keeps all routing / loading logic out of StudioWorkspace itself.
 */
import { useEffect, useState } from 'react'
import { useParams, useSearchParams, useNavigate } from 'react-router-dom'
import Spinner from '../../components/ui/Spinner.jsx'
import { designService } from '../../services/designService.js'
import { loadSelection, clearSelection } from './studioSelection.js'
import StudioWorkspace from './StudioWorkspace.jsx'

export default function StudioWorkspaceRoute() {
  const { designId: editId } = useParams()
  const [searchParams]       = useSearchParams()
  const remixId              = searchParams.get('remixId')
  const navigate             = useNavigate()

  const [state, setState] = useState(null)   // { meta, initialSides, designId }
  const [error, setError] = useState(null)

  useEffect(() => {
    async function init() {
      try {
        if (editId) {
          // Edit existing design
          const d = await designService.get(editId)
          setState({
            designId: d.id,
            meta: {
              category:     d.editorStateJson ? JSON.parse(d.editorStateJson).category : 'tshirt',
              productId:    d.productId,
              productName:  d.productName,
              variantId:    d.variantId,
              variantLabel: null,
              productColor: d.selectedColor ?? '#ffffff',
              fit:          d.selectedFit,
              sleeveLength: d.selectedSleeveType,
            },
            initialSides: {
              front: d.frontArtworkJson,
              back:  d.backArtworkJson,
            },
          })
        } else if (remixId) {
          // Remix: load source design art, clear ids so a new one gets created
          const d = await designService.get(remixId)
          setState({
            designId: null,
            meta: {
              category:     d.editorStateJson ? JSON.parse(d.editorStateJson).category : 'tshirt',
              productId:    d.productId,
              productName:  d.productName,
              variantId:    d.variantId,
              variantLabel: null,
              productColor: d.selectedColor ?? '#ffffff',
              fit:          d.selectedFit,
              sleeveLength: d.selectedSleeveType,
              name:         `Remix of ${d.name}`,
            },
            initialSides: {
              front: d.frontArtworkJson,
              back:  d.backArtworkJson,
            },
          })
        } else {
          // New design — read selection set by StudioSelectPage
          const sel = loadSelection()
          clearSelection()
          if (!sel.categoryId) {
            navigate('/studio', { replace: true })
            return
          }
          setState({
            designId: null,
            meta: {
              category:     sel.categoryId,
              productId:    sel.productId,
              productName:  null,
              variantId:    sel.variantId,
              variantLabel: null,
              productColor: sel.color ?? '#ffffff',
              fit:          sel.fit,
              sleeveLength: sel.sleeveLength,
              name:         'Untitled design',
            },
            initialSides: { front: null, back: null },
          })
        }
      } catch (e) {
        setError(e.userMessage ?? 'Could not load design.')
      }
    }
    init()
  }, [editId, remixId, navigate])

  if (error) {
    return (
      <div className="pv-state" style={{ minHeight: '100dvh' }}>
        <p className="pv-state__title" style={{ color: 'var(--danger)' }}>Failed to load studio</p>
        <p className="pv-state__desc">{error}</p>
        <button className="pv-btn pv-btn--secondary" onClick={() => navigate('/studio')}>Back to Studio</button>
      </div>
    )
  }

  if (!state) {
    return (
      <div className="pv-state" style={{ minHeight: '100dvh' }}>
        <Spinner size={32} label="Loading studio…" />
      </div>
    )
  }

  return (
    <StudioWorkspace
      meta={state.meta}
      initialSides={state.initialSides}
      designId={state.designId}
    />
  )
}
