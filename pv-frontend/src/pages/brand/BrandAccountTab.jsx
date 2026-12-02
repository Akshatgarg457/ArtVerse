import { useEffect, useState } from 'react';
import Button from '../../components/common/Button';
import {
  fetchNotificationPreferences,
  resubmitBrandApplication,
  updateBrandProfile,
  updateNotificationPreferences,
} from '../../services/brand';
import { changePassword } from '../../services/auth';
import { getApiErrorMessage, getApiFieldErrors } from '../../utils/apiError';
import { formatDateTime } from '../../utils/format';
import { StatusBadge } from './brandUi';

const PROFILE_FIELDS = [
  'brandName',
  'ownerName',
  'contactNumber',
  'description',
  'logoUrl',
  'coverImageUrl',
  'websiteUrl',
  'businessAddress',
  'businessRegistrationInfo',
  'brandCategory',
  'socialLinks',
];

function toProfileForm(profile) {
  return {
    brandName: profile.brandName ?? '',
    ownerName: profile.ownerName ?? '',
    contactNumber: profile.contactNumber ?? '',
    description: profile.description ?? '',
    logoUrl: profile.logoUrl ?? '',
    coverImageUrl: profile.coverImageUrl ?? '',
    websiteUrl: profile.websiteUrl ?? '',
    businessAddress: profile.businessAddress ?? '',
    businessRegistrationInfo: profile.businessRegistrationInfo ?? '',
    brandCategory: profile.brandCategory ?? '',
    socialLinks: profile.socialLinks ?? '',
  };
}

export function BrandProfileTab({ profile, onUpdated, toast }) {
  const [form, setForm] = useState(() => toProfileForm(profile));
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const [resubmitting, setResubmitting] = useState(false);

  const [lastProfile, setLastProfile] = useState(profile);
  if (profile !== lastProfile) {
    setLastProfile(profile);
    setForm(toProfileForm(profile));
  }

  const update = (field, value) => setForm((current) => ({ ...current, [field]: value }));

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!form.brandName.trim() || !form.ownerName.trim()) {
      setErrors({
        brandName: form.brandName.trim() ? undefined : 'Brand name is required',
        ownerName: form.ownerName.trim() ? undefined : 'Owner name is required',
      });
      return;
    }
    setSaving(true);
    setFormError('');
    setErrors({});
    try {
      const updated = await updateBrandProfile(form);
      toast('success', updated.status === 'PENDING'
        ? 'Profile updated — sensitive changes were sent for admin re-approval'
        : 'Profile updated');
      onUpdated(updated);
    } catch (error) {
      const fieldErrors = getApiFieldErrors(error, PROFILE_FIELDS);
      setErrors(fieldErrors);
      if (Object.keys(fieldErrors).length === 0) setFormError(getApiErrorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  const handleResubmit = async () => {
    setResubmitting(true);
    try {
      const updated = await resubmitBrandApplication();
      toast('success', 'Application resubmitted for review');
      onUpdated(updated);
    } catch (error) {
      toast('error', getApiErrorMessage(error));
    } finally {
      setResubmitting(false);
    }
  };

  return (
    <div className="cm-brand-panel">
      <div className="cm-brand-panel__header">
        <h2 className="cm-brand-panel__title">Brand Profile</h2>
        <span className="cm-brand-panel__status">Application status: <StatusBadge status={profile.status} /></span>
      </div>

      <div className="cm-brand-profile-meta">
        <div><span>Business email</span><strong>{profile.businessEmail}</strong></div>
        <div><span>Account status</span><strong>{profile.accountStatus}</strong></div>
        <div><span>Submitted</span><strong>{formatDateTime(profile.submittedAt)}</strong></div>
        <div><span>Last reviewed</span><strong>{formatDateTime(profile.reviewedAt)}</strong></div>
      </div>

      {profile.status === 'REJECTED' && (
        <div className="cm-brand-alert cm-brand-alert--danger" role="alert">
          <div>
            <strong>Application rejected.</strong> {profile.rejectionReason || 'No reason provided.'}
          </div>
          <Button variant="primary" size="sm" onClick={handleResubmit} disabled={resubmitting}>
            {resubmitting ? 'Resubmitting…' : 'Resubmit application'}
          </Button>
        </div>
      )}

      {profile.status === 'PENDING' && (
        <div className="cm-brand-alert cm-brand-alert--info">
          Your application is awaiting admin review. Product management unlocks once an admin approves your brand.
        </div>
      )}

      <p className="cm-brand-panel__hint">
        Changing your brand name, owner name or registration information after approval sends the profile back for review.
      </p>

      {formError && <div className="cm-brand-alert" role="alert">{formError}</div>}

      <form className="cm-brand-form" onSubmit={handleSubmit}>
        <div className="cm-brand-form__row">
          <div className="cm-brand-field">
            <label htmlFor="profile-brandName">Brand name *</label>
            <input id="profile-brandName" value={form.brandName} maxLength={150} onChange={(e) => update('brandName', e.target.value)} />
            {errors.brandName && <span className="cm-brand-field__error">{errors.brandName}</span>}
          </div>
          <div className="cm-brand-field">
            <label htmlFor="profile-ownerName">Owner name *</label>
            <input id="profile-ownerName" value={form.ownerName} maxLength={150} onChange={(e) => update('ownerName', e.target.value)} />
            {errors.ownerName && <span className="cm-brand-field__error">{errors.ownerName}</span>}
          </div>
        </div>

        <div className="cm-brand-form__row">
          <div className="cm-brand-field">
            <label htmlFor="profile-contactNumber">Contact number</label>
            <input id="profile-contactNumber" value={form.contactNumber} maxLength={30} onChange={(e) => update('contactNumber', e.target.value)} />
            {errors.contactNumber && <span className="cm-brand-field__error">{errors.contactNumber}</span>}
          </div>
          <div className="cm-brand-field">
            <label htmlFor="profile-brandCategory">Brand category</label>
            <input id="profile-brandCategory" value={form.brandCategory} maxLength={100} onChange={(e) => update('brandCategory', e.target.value)} />
            {errors.brandCategory && <span className="cm-brand-field__error">{errors.brandCategory}</span>}
          </div>
        </div>

        <div className="cm-brand-form__row">
          <div className="cm-brand-field">
            <label htmlFor="profile-websiteUrl">Website</label>
            <input id="profile-websiteUrl" value={form.websiteUrl} maxLength={500} onChange={(e) => update('websiteUrl', e.target.value)} />
            {errors.websiteUrl && <span className="cm-brand-field__error">{errors.websiteUrl}</span>}
          </div>
          <div className="cm-brand-field">
            <label htmlFor="profile-socialLinks">Social links</label>
            <input id="profile-socialLinks" value={form.socialLinks} maxLength={1000} onChange={(e) => update('socialLinks', e.target.value)} />
            {errors.socialLinks && <span className="cm-brand-field__error">{errors.socialLinks}</span>}
          </div>
        </div>

        <div className="cm-brand-form__row">
          <div className="cm-brand-field">
            <label htmlFor="profile-logoUrl">Logo URL</label>
            <input id="profile-logoUrl" value={form.logoUrl} maxLength={500} onChange={(e) => update('logoUrl', e.target.value)} />
            {errors.logoUrl && <span className="cm-brand-field__error">{errors.logoUrl}</span>}
          </div>
          <div className="cm-brand-field">
            <label htmlFor="profile-coverImageUrl">Cover image URL</label>
            <input id="profile-coverImageUrl" value={form.coverImageUrl} maxLength={500} onChange={(e) => update('coverImageUrl', e.target.value)} />
            {errors.coverImageUrl && <span className="cm-brand-field__error">{errors.coverImageUrl}</span>}
          </div>
        </div>

        <div className="cm-brand-field">
          <label htmlFor="profile-businessAddress">Business address</label>
          <textarea id="profile-businessAddress" rows={2} maxLength={1000} value={form.businessAddress} onChange={(e) => update('businessAddress', e.target.value)} />
          {errors.businessAddress && <span className="cm-brand-field__error">{errors.businessAddress}</span>}
        </div>

        <div className="cm-brand-field">
          <label htmlFor="profile-registration">Business registration info</label>
          <input id="profile-registration" value={form.businessRegistrationInfo} maxLength={500} onChange={(e) => update('businessRegistrationInfo', e.target.value)} />
          {errors.businessRegistrationInfo && <span className="cm-brand-field__error">{errors.businessRegistrationInfo}</span>}
        </div>

        <div className="cm-brand-field">
          <label htmlFor="profile-description">Description</label>
          <textarea id="profile-description" rows={4} maxLength={5000} value={form.description} onChange={(e) => update('description', e.target.value)} />
          {errors.description && <span className="cm-brand-field__error">{errors.description}</span>}
        </div>

        <div className="cm-brand-form__actions">
          <Button type="submit" variant="primary" size="md" disabled={saving}>
            {saving ? 'Saving…' : 'Save profile'}
          </Button>
        </div>
      </form>
    </div>
  );
}

export function BrandSettingsTab({ profile, toast }) {
  const [password, setPassword] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [passwordError, setPasswordError] = useState('');
  const [changing, setChanging] = useState(false);

  const [prefs, setPrefs] = useState({ orderUpdates: true, reviewUpdates: true, accountUpdates: true });
  const [prefsState, setPrefsState] = useState({ loading: true, error: '' });
  const [savingPrefs, setSavingPrefs] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    fetchNotificationPreferences({ signal: controller.signal })
      .then((data) => {
        if (controller.signal.aborted) return;
        setPrefs({
          orderUpdates: Boolean(data?.orderUpdates),
          reviewUpdates: Boolean(data?.reviewUpdates),
          accountUpdates: Boolean(data?.accountUpdates),
        });
        setPrefsState({ loading: false, error: '' });
      })
      .catch((error) => {
        if (controller.signal.aborted) return;
        setPrefsState({ loading: false, error: getApiErrorMessage(error) });
      });
    return () => controller.abort();
  }, []);

  const handlePassword = async (event) => {
    event.preventDefault();
    setPasswordError('');
    if (!password.currentPassword) {
      setPasswordError('Enter your current password');
      return;
    }
    if (password.newPassword.length < 8 || password.newPassword.length > 100) {
      setPasswordError('New password must be between 8 and 100 characters');
      return;
    }
    if (password.newPassword !== password.confirmPassword) {
      setPasswordError('Passwords do not match');
      return;
    }
    setChanging(true);
    try {
      await changePassword({ currentPassword: password.currentPassword, newPassword: password.newPassword });
      toast('success', 'Password changed');
      setPassword({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (error) {
      setPasswordError(getApiErrorMessage(error));
    } finally {
      setChanging(false);
    }
  };

  const savePrefs = async () => {
    setSavingPrefs(true);
    try {
      const updated = await updateNotificationPreferences(prefs);
      setPrefs({
        orderUpdates: Boolean(updated?.orderUpdates),
        reviewUpdates: Boolean(updated?.reviewUpdates),
        accountUpdates: Boolean(updated?.accountUpdates),
      });
      toast('success', 'Notification preferences saved');
    } catch (error) {
      toast('error', getApiErrorMessage(error));
    } finally {
      setSavingPrefs(false);
    }
  };

  return (
    <div className="cm-brand-settings">
      <section className="cm-brand-panel">
        <div className="cm-brand-panel__header">
          <h2 className="cm-brand-panel__title">Change Password</h2>
        </div>
        {passwordError && <div className="cm-brand-alert" role="alert">{passwordError}</div>}
        <form className="cm-brand-form" onSubmit={handlePassword}>
          <div className="cm-brand-field">
            <label htmlFor="current-password">Current password</label>
            <input id="current-password" type="password" autoComplete="current-password" value={password.currentPassword} onChange={(e) => setPassword((p) => ({ ...p, currentPassword: e.target.value }))} />
          </div>
          <div className="cm-brand-form__row">
            <div className="cm-brand-field">
              <label htmlFor="new-password">New password</label>
              <input id="new-password" type="password" autoComplete="new-password" value={password.newPassword} onChange={(e) => setPassword((p) => ({ ...p, newPassword: e.target.value }))} />
            </div>
            <div className="cm-brand-field">
              <label htmlFor="confirm-password">Confirm new password</label>
              <input id="confirm-password" type="password" autoComplete="new-password" value={password.confirmPassword} onChange={(e) => setPassword((p) => ({ ...p, confirmPassword: e.target.value }))} />
            </div>
          </div>
          <div className="cm-brand-form__actions">
            <Button type="submit" variant="primary" size="sm" disabled={changing}>
              {changing ? 'Changing…' : 'Change password'}
            </Button>
          </div>
        </form>
      </section>

      <section className="cm-brand-panel">
        <div className="cm-brand-panel__header">
          <h2 className="cm-brand-panel__title">Notification Preferences</h2>
        </div>
        {prefsState.loading ? (
          <p className="cm-brand-panel__hint">Loading preferences…</p>
        ) : prefsState.error ? (
          <div className="cm-brand-alert" role="alert">{prefsState.error}</div>
        ) : (
          <>
            <div className="cm-brand-toggles">
              <label className="cm-brand-check">
                <input type="checkbox" checked={prefs.orderUpdates} onChange={(e) => setPrefs((p) => ({ ...p, orderUpdates: e.target.checked }))} />
                <span>Order updates (new orders, fulfilment changes)</span>
              </label>
              <label className="cm-brand-check">
                <input type="checkbox" checked={prefs.reviewUpdates} onChange={(e) => setPrefs((p) => ({ ...p, reviewUpdates: e.target.checked }))} />
                <span>Review activity on your products</span>
              </label>
              <label className="cm-brand-check">
                <input type="checkbox" checked={prefs.accountUpdates} onChange={(e) => setPrefs((p) => ({ ...p, accountUpdates: e.target.checked }))} />
                <span>Account and product approval updates</span>
              </label>
            </div>
            <div className="cm-brand-form__actions">
              <Button variant="primary" size="sm" onClick={savePrefs} disabled={savingPrefs}>
                {savingPrefs ? 'Saving…' : 'Save preferences'}
              </Button>
            </div>
          </>
        )}
      </section>

      <section className="cm-brand-panel">
        <div className="cm-brand-panel__header">
          <h2 className="cm-brand-panel__title">Account</h2>
        </div>
        <div className="cm-brand-profile-meta">
          <div><span>Role</span><strong>BRAND (fixed)</strong></div>
          <div><span>Application status</span><strong><StatusBadge status={profile.status} /></strong></div>
          <div><span>Account status</span><strong>{profile.accountStatus}</strong></div>
        </div>
        <p className="cm-brand-panel__hint">
          Brands cannot change their own role, approval status or suspension state. Contact a platform administrator
          for account-level changes.
        </p>
      </section>
    </div>
  );
}
