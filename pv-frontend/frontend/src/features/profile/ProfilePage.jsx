import { useState, useCallback } from 'react'
import { UserCircle, Lock }  from 'lucide-react'
import { userService }       from '../../services/userService.js'
import { authService }       from '../../services/authService.js'
import { useApi }            from '../../hooks/useApi.js'
import { useToast }          from '../../hooks/useToast.js'
import { useDocumentTitle }  from '../../hooks/useDocumentTitle.js'
import { Button }            from '../../components/ui/Button.jsx'
import PageHeader            from '../../components/ui/PageHeader.jsx'
import DataState             from '../../components/feedback/DataState.jsx'
import { toApiError }        from '../../utils/apiError.js'

export default function ProfilePage() {
  useDocumentTitle('My Profile')
  const toast  = useToast()

  const fetch = useCallback(() => userService.getMe(), [])
  const { data: profile, loading, error, reload } = useApi(fetch, [])

  const [profileFields, setProfileFields] = useState(null)
  const [profileSaving, setProfileSaving] = useState(false)
  const [pwFields,  setPwFields]  = useState({ currentPassword: '', newPassword: '', confirm: '' })
  const [pwErrors,  setPwErrors]  = useState({})
  const [pwSaving,  setPwSaving]  = useState(false)

  // Initialise edit fields from loaded profile
  const pf = profileFields ?? (profile ? { displayName: profile.name ?? '', avatarUrl: profile.avatarUrl ?? '', profileDescription: profile.description ?? '' } : null)

  async function saveProfile(e) {
    e.preventDefault()
    if (!pf) return
    setProfileSaving(true)
    try {
      await userService.updateProfile(pf)
      toast.success('Profile updated.')
      reload()
    } catch (err) {
      toast.error(toApiError(err).message)
    } finally { setProfileSaving(false) }
  }

  async function changePassword(e) {
    e.preventDefault()
    const errs = {}
    if (!pwFields.currentPassword)         errs.currentPassword = 'Required'
    if (pwFields.newPassword.length < 8)   errs.newPassword     = 'Min 8 characters'
    if (pwFields.newPassword !== pwFields.confirm) errs.confirm = 'Passwords do not match'
    setPwErrors(errs)
    if (Object.keys(errs).length) return

    setPwSaving(true)
    try {
      await authService.changePassword({ currentPassword: pwFields.currentPassword, newPassword: pwFields.newPassword })
      toast.success('Password changed.')
      setPwFields({ currentPassword: '', newPassword: '', confirm: '' })
    } catch (err) {
      toast.error(toApiError(err).message)
    } finally { setPwSaving(false) }
  }

  return (
    <div style={{ maxWidth: 640 }}>
      <PageHeader title="My Profile" />

      <DataState loading={loading} error={error} onRetry={reload}>
        {profile && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-6)' }}>
            {/* Profile info */}
            <div className="pv-card">
              <div className="pv-row" style={{ marginBottom: 'var(--space-5)' }}>
                <UserCircle size={22} color="var(--primary)" aria-hidden="true" />
                <h2 style={{ fontSize: 'var(--fs-xl)' }}>Profile information</h2>
              </div>
              {pf && (
                <form onSubmit={saveProfile} style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
                  <div className="pv-field">
                    <label className="pv-label" htmlFor="displayName">Display name</label>
                    <input id="displayName" className="pv-input" value={pf.displayName}
                      onChange={(e) => setProfileFields({ ...pf, displayName: e.target.value })} />
                  </div>
                  <div className="pv-field">
                    <label className="pv-label" htmlFor="avatarUrl">Avatar URL</label>
                    <input id="avatarUrl" className="pv-input" type="url" value={pf.avatarUrl}
                      placeholder="https://…" onChange={(e) => setProfileFields({ ...pf, avatarUrl: e.target.value })} />
                    <span className="pv-hint">Paste any public image URL</span>
                  </div>
                  <div className="pv-field">
                    <label className="pv-label" htmlFor="bio">Bio</label>
                    <textarea id="bio" className="pv-textarea" rows={3} value={pf.profileDescription}
                      onChange={(e) => setProfileFields({ ...pf, profileDescription: e.target.value })} />
                  </div>
                  <div className="pv-field">
                    <label className="pv-label">Email</label>
                    <input className="pv-input" value={profile.email} disabled />
                    <span className="pv-hint">Email cannot be changed.</span>
                  </div>
                  <div className="pv-field">
                    <label className="pv-label">Role</label>
                    <input className="pv-input" value={profile.role} disabled />
                  </div>
                  <Button type="submit" loading={profileSaving} style={{ alignSelf: 'flex-start' }}>
                    Save changes
                  </Button>
                </form>
              )}
            </div>

            {/* Change password */}
            <div className="pv-card">
              <div className="pv-row" style={{ marginBottom: 'var(--space-5)' }}>
                <Lock size={22} color="var(--primary)" aria-hidden="true" />
                <h2 style={{ fontSize: 'var(--fs-xl)' }}>Change password</h2>
              </div>
              <form onSubmit={changePassword} style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
                {[
                  { id: 'currentPassword', label: 'Current password', key: 'currentPassword' },
                  { id: 'newPassword',     label: 'New password',     key: 'newPassword' },
                  { id: 'confirm',         label: 'Confirm new',       key: 'confirm' },
                ].map(({ id, label, key }) => (
                  <div className="pv-field" key={id}>
                    <label className="pv-label" htmlFor={id}>{label}</label>
                    <input id={id} type="password" className={`pv-input${pwErrors[key] ? ' is-invalid' : ''}`}
                      value={pwFields[key]} onChange={(e) => setPwFields({ ...pwFields, [key]: e.target.value })} />
                    {pwErrors[key] && <span className="pv-field-error">{pwErrors[key]}</span>}
                  </div>
                ))}
                <Button type="submit" variant="secondary" loading={pwSaving} style={{ alignSelf: 'flex-start' }}>
                  Update password
                </Button>
              </form>
            </div>
          </div>
        )}
      </DataState>
    </div>
  )
}
