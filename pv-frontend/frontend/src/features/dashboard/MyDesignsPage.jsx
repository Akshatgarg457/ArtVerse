import { useCallback, useState } from 'react'
import { Link }            from 'react-router-dom'
import { Plus, Image, Edit2, Globe, Trash2, Copy } from 'lucide-react'
import { designService }   from '../../services/designService.js'
import { useApi }          from '../../hooks/useApi.js'
import { useToast }        from '../../hooks/useToast.js'
import { useDocumentTitle }from '../../hooks/useDocumentTitle.js'
import { Button, LinkButton } from '../../components/ui/Button.jsx'
import Badge               from '../../components/ui/Badge.jsx'
import PageHeader          from '../../components/ui/PageHeader.jsx'
import DataState           from '../../components/feedback/DataState.jsx'
import Dialog              from '../../components/ui/Dialog.jsx'
import { formatDate }      from '../../utils/format.js'

const STATUS_BADGE = {
  DRAFT:     { tone: 'default', label: 'Draft' },
  PUBLISHED: { tone: 'green',  label: 'Published' },
  ARCHIVED:  { tone: 'red',    label: 'Archived' },
}

export default function MyDesignsPage() {
  useDocumentTitle('My Designs')
  const toast = useToast()

  const [page, setPage]   = useState(0)
  const [deleteId, setDeleteId] = useState(null)
  const [working, setWorking]   = useState(false)

  const fetch = useCallback(() => designService.list({ page }), [page])
  const { data, loading, error, reload } = useApi(fetch, [page])

  const items      = data?.items      ?? []
  const totalPages = data?.totalPages ?? 1

  async function handlePublish(id) {
    setWorking(true)
    try {
      await designService.publish(id)
      toast.success('Design published to the community!')
      reload()
    } catch (e) {
      toast.error(e.userMessage ?? 'Could not publish design.')
    } finally { setWorking(false) }
  }

  async function handleDuplicate(id) {
    setWorking(true)
    try {
      await designService.duplicate(id)
      toast.success('Design duplicated.')
      reload()
    } catch (e) {
      toast.error(e.userMessage ?? 'Could not duplicate.')
    } finally { setWorking(false) }
  }

  async function confirmDelete() {
    if (!deleteId) return
    setWorking(true)
    try {
      await designService.delete(deleteId)
      toast.success('Design deleted.')
      setDeleteId(null)
      reload()
    } catch (e) {
      toast.error(e.userMessage ?? 'Could not delete.')
    } finally { setWorking(false) }
  }

  return (
    <div>
      <PageHeader
        title="My Designs"
        description="All your saved designs"
        actions={
          <LinkButton to="/studio" leftIcon={<Plus size={16} />}>New design</LinkButton>
        }
      />

      <DataState
        loading={loading} error={error} onRetry={reload}
        isEmpty={items.length === 0}
        empty={{
          icon: Image,
          title: 'No designs yet',
          description: 'Start the Design Studio to create your first design.',
          action: <LinkButton to="/studio" leftIcon={<Plus size={16} />}>Create design</LinkButton>,
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 0 }}>
          {items.map((d) => {
            const { tone, label } = STATUS_BADGE[d.status] ?? STATUS_BADGE.DRAFT
            return (
              <div key={d.id} style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-4)', padding: 'var(--space-4)', borderBottom: '1px solid var(--border)' }}>
                {/* Thumb */}
                <div style={{ width: 64, height: 64, borderRadius: 'var(--radius-md)', overflow: 'hidden', background: 'var(--surface-2)', flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  {d.frontPreviewUrl
                    ? <img src={d.frontPreviewUrl} alt={d.name} style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
                    : <Image size={24} color="var(--text-subtle)" />
                  }
                </div>

                {/* Info */}
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div className="pv-row" style={{ gap: 'var(--space-2)' }}>
                    <span style={{ fontWeight: 700, fontSize: 'var(--fs-sm)' }}>{d.name}</span>
                    <Badge tone={tone}>{label}</Badge>
                  </div>
                  <p className="pv-muted" style={{ marginTop: 2 }}>
                    {d.productName ?? 'Custom design'} · {formatDate(d.updatedAt)}
                  </p>
                </div>

                {/* Actions */}
                <div className="pv-row" style={{ gap: 'var(--space-2)', flexShrink: 0 }}>
                  <Link to={`/studio/edit/${d.id}`} className="pv-icon-btn" title="Edit design">
                    <Edit2 size={15} />
                  </Link>
                  {d.status === 'DRAFT' && (
                    <button className="pv-icon-btn" title="Publish" disabled={working} onClick={() => handlePublish(d.id)}>
                      <Globe size={15} />
                    </button>
                  )}
                  <button className="pv-icon-btn" title="Duplicate" disabled={working} onClick={() => handleDuplicate(d.id)}>
                    <Copy size={15} />
                  </button>
                  <button className="pv-icon-btn" title="Delete" style={{ color: 'var(--danger)' }} onClick={() => setDeleteId(d.id)}>
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            )
          })}
        </div>

        {totalPages > 1 && (
          <div className="pv-pagination">
            <button className="pv-page-btn" disabled={page === 0} onClick={() => setPage((p) => p - 1)}>‹</button>
            {Array.from({ length: totalPages }).map((_, i) => (
              <button key={i} className={`pv-page-btn${i === page ? ' active' : ''}`} onClick={() => setPage(i)}>{i + 1}</button>
            ))}
            <button className="pv-page-btn" disabled={page >= totalPages - 1} onClick={() => setPage((p) => p + 1)}>›</button>
          </div>
        )}
      </DataState>

      {/* Delete confirmation */}
      <Dialog open={!!deleteId} onClose={() => setDeleteId(null)} title="Delete design"
        description="This will archive the design and cannot be undone."
        footer={
          <>
            <Button variant="secondary" onClick={() => setDeleteId(null)}>Cancel</Button>
            <Button variant="danger" loading={working} onClick={confirmDelete}>Delete</Button>
          </>
        }
      />
    </div>
  )
}
