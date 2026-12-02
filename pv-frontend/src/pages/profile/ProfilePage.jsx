import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import Button from '../../components/common/Button';
import { useAuth } from '../../context/AuthContext';
import { changePassword, fetchProfile, updateProfile } from '../../services/profile';
import { updateSecurityQuestion } from '../../services/auth';
import { getApiErrorMessage, getApiFieldErrors } from '../../utils/apiError';
import { formatDateTime } from '../../utils/format';
import { SECURITY_QUESTIONS } from '../../utils/securityQuestions';
import './ProfilePage.css';

const NAME_MAX = 100;
const IMAGE_MAX = 2048;
const PASSWORD_MIN = 8;
const PASSWORD_MAX = 72;

const PROFILE_FIELDS = ['name', 'profileImage'];
const PASSWORD_FIELDS = ['currentPassword', 'newPassword'];
const SECURITY_FIELDS = ['currentPassword', 'question', 'answer'];

const QUICK_LINKS = [
  {
    to: '/orders',
    label: 'My Orders',
    description: 'Track your orders and payments.',
  },
  {
    to: '/cart',
    label: 'Cart',
    description: 'Review your cart and check out.',
  },
  {
    to: '/designs',
    label: 'My Designs',
    description: 'Open the designs you have saved.',
  },
  {
    to: '/community',
    label: 'Community',
    description: 'See community designs and activity.',
  },
  {
    to: '/marketplace',
    label: 'Marketplace',
    description: 'Browse products to customize and buy.',
  },
];

function getInitials(name, username) {
  const source = (name || username || '?').trim();
  return source
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase() || '?';
}

function Avatar({ profile }) {
  const [broken, setBroken] = useState(false);
  const url = profile?.profileImage;

  if (url && !broken) {
    return (
      <img
        className="cm-profile__avatar-img"
        src={url}
        alt=""
        onError={() => setBroken(true)}
      />
    );
  }

  return (
    <span className="cm-profile__avatar" aria-hidden="true">
      {getInitials(profile?.name, profile?.username)}
    </span>
  );
}

function ProfileSkeleton() {
  return (
    <div className="cm-profile__skeleton" role="status" aria-live="polite">
      <span className="cm-sr-only">Loading your profile…</span>
      <div className="cm-profile__skeleton-identity" aria-hidden="true">
        <span className="cm-skeleton cm-profile__skeleton-avatar" />
        <div className="cm-profile__skeleton-identity-lines">
          <span className="cm-skeleton cm-profile__skeleton-line cm-profile__skeleton-line--name" />
          <span className="cm-skeleton cm-profile__skeleton-line cm-profile__skeleton-line--short" />
        </div>
      </div>
      <div className="cm-profile__skeleton-grid" aria-hidden="true">
        <span className="cm-skeleton cm-profile__skeleton-panel" />
        <span className="cm-skeleton cm-profile__skeleton-panel cm-profile__skeleton-panel--aside" />
      </div>
    </div>
  );
}

function ProfileState({ tone = 'default', title, message, children }) {
  const isError = tone === 'error';

  return (
    <div className="cm-profile__state" role={isError ? 'alert' : undefined}>
      <span
        className={`cm-profile__state-icon ${isError ? 'is-error' : ''}`.trim()}
        aria-hidden="true"
      >
        <svg viewBox="0 0 24 24" width="34" height="34" fill="none" stroke="currentColor" strokeWidth="1.5">
          {isError ? (
            <>
              <path d="M12 4 2.8 20h18.4L12 4Z" strokeLinejoin="round" />
              <path d="M12 9.5v4.5" strokeLinecap="round" />
              <circle cx="12" cy="17" r="0.9" fill="currentColor" stroke="none" />
            </>
          ) : (
            <>
              <circle cx="12" cy="12" r="8.5" />
              <circle cx="12" cy="10" r="3" />
              <path d="M5.8 18.2c1.3-2.3 3.6-3.7 6.2-3.7s4.9 1.4 6.2 3.7" strokeLinecap="round" />
            </>
          )}
        </svg>
      </span>
      <h2>{title}</h2>
      <p>{message}</p>
      {children}
    </div>
  );
}

function ProfileField({ id, label, error, hint, counter, counterLimit, children }) {
  return (
    <div className="cm-profile__field">
      <label htmlFor={id}>{label}</label>
      {children}
      <div className="cm-profile__field-meta">
        {error ? (
          <p className="cm-profile__field-error" id={`${id}-error`} role="alert">
            {error}
          </p>
        ) : hint ? (
          <span id={`${id}-hint`}>{hint}</span>
        ) : (
          <span />
        )}
        {counterLimit !== undefined && (
          <span className={`cm-profile__counter ${counter >= counterLimit ? 'is-limit' : ''}`.trim()}>
            {counter}/{counterLimit}
          </span>
        )}
      </div>
    </div>
  );
}

function ProfilePage() {
  const { logout, refreshUser } = useAuth();

  const [reloadKey, setReloadKey] = useState(0);
  const [state, setState] = useState({ key: null, profile: null, error: '' });
  const [notice, setNotice] = useState(null);

  const [draft, setDraft] = useState(null);
  const [profileFieldErrors, setProfileFieldErrors] = useState({});
  const [profileFormError, setProfileFormError] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);
  const savingProfileRef = useRef(false);

  const [pwDraft, setPwDraft] = useState({ currentPassword: '', newPassword: '' });
  const [pwFieldErrors, setPwFieldErrors] = useState({});
  const [pwFormError, setPwFormError] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);
  const savingPasswordRef = useRef(false);

  const [sqDraft, setSqDraft] = useState({ currentPassword: '', question: '', answer: '' });
  const [sqFieldErrors, setSqFieldErrors] = useState({});
  const [sqFormError, setSqFormError] = useState('');
  const [savingSecurity, setSavingSecurity] = useState(false);
  const savingSecurityRef = useRef(false);

  const requestKey = reloadKey;
  const isLoading = state.key !== requestKey;
  const profile = state.profile;

  const isDirty = useMemo(() => {
    if (!profile || !draft) return false;
    const same = (draftValue, original) =>
      draftValue.trim() === (original ?? '').trim();
    return (
      !same(draft.name, profile.name) ||
      !same(draft.profileImage, profile.profileImage)
    );
  }, [profile, draft]);

  useEffect(() => {
    const controller = new AbortController();

    fetchProfile({ signal: controller.signal })
      .then((loaded) => {
        if (controller.signal.aborted) return;
        setState({ key: requestKey, profile: loaded, error: '' });
        setDraft({
          name: loaded.name ?? '',
          profileImage: loaded.profileImage ?? '',
        });
      })
      .catch((error) => {
        if (controller.signal.aborted) return;
        if (error.response?.status === 401) {
          logout();
          return;
        }
        setState({ key: requestKey, profile: null, error: getApiErrorMessage(error) });
      });

    return () => controller.abort();
  }, [requestKey, logout]);

  const handleDraftChange = (field) => (event) => {
    const { value } = event.target;
    setDraft((current) => ({ ...current, [field]: value }));
    setProfileFieldErrors((current) => {
      if (!current[field]) return current;
      const next = { ...current };
      delete next[field];
      return next;
    });
  };

  const handleProfileSubmit = async (event) => {
    event.preventDefault();
    if (savingProfileRef.current || !draft) return;

    const errors = {};
    const trimmedName = draft.name.trim();
    if (trimmedName === '') {
      errors.name = 'Name is required';
    } else if (trimmedName.length > NAME_MAX) {
      errors.name = `Name must not exceed ${NAME_MAX} characters`;
    }

    const trimmedImage = draft.profileImage.trim();
    if (trimmedImage.length > IMAGE_MAX) {
      errors.profileImage = `Profile image URL must not exceed ${IMAGE_MAX} characters`;
    }

    if (Object.keys(errors).length > 0) {
      setProfileFieldErrors(errors);
      return;
    }

    setProfileFieldErrors({});
    setProfileFormError('');
    setNotice(null);
    savingProfileRef.current = true;
    setSavingProfile(true);

    try {
      const updated = await updateProfile({
        name: trimmedName,
        profileImage: trimmedImage === '' ? null : trimmedImage,
      });
      setProfileFieldErrors({});
      setState((current) => ({ ...current, profile: updated }));
      setDraft({
        name: updated.name ?? '',
        profileImage: updated.profileImage ?? '',
      });
      setNotice({ tone: 'success', message: 'Profile updated.' });
      refreshUser().catch((error) => {
        setNotice({
          tone: 'error',
          message: `Profile saved, but the session display could not be refreshed: ${getApiErrorMessage(error)}`,
        });
      });
    } catch (error) {
      if (error.response?.status === 401) {
        logout();
        return;
      }
      const fieldErrors = getApiFieldErrors(error, PROFILE_FIELDS);
      if (Object.keys(fieldErrors).length > 0) {
        setProfileFieldErrors(fieldErrors);
        return;
      }
      setProfileFormError(getApiErrorMessage(error));
    } finally {
      savingProfileRef.current = false;
      setSavingProfile(false);
    }
  };

  const handlePwChange = (field) => (event) => {
    const { value } = event.target;
    setPwDraft((current) => ({ ...current, [field]: value }));
    setPwFieldErrors((current) => {
      if (!current[field]) return current;
      const next = { ...current };
      delete next[field];
      return next;
    });
  };

  const handlePasswordSubmit = async (event) => {
    event.preventDefault();
    if (savingPasswordRef.current) return;

    const errors = {};
    if (pwDraft.currentPassword.trim() === '') {
      errors.currentPassword = 'Current password is required';
    }
    const newPassword = pwDraft.newPassword;
    if (newPassword.trim() === '') {
      errors.newPassword = 'New password is required';
    } else if (newPassword.length < PASSWORD_MIN || newPassword.length > PASSWORD_MAX) {
      errors.newPassword = `New password must be between ${PASSWORD_MIN} and ${PASSWORD_MAX} characters`;
    }

    if (Object.keys(errors).length > 0) {
      setPwFieldErrors(errors);
      return;
    }

    setPwFieldErrors({});
    setPwFormError('');
    setNotice(null);
    savingPasswordRef.current = true;
    setSavingPassword(true);

    try {
      await changePassword({
        currentPassword: pwDraft.currentPassword,
        newPassword,
      });
      setPwDraft({ currentPassword: '', newPassword: '' });
      setNotice({ tone: 'success', message: 'Password updated. Use your new password next time you sign in.' });
    } catch (error) {
      if (error.response?.status === 401) {
        logout();
        return;
      }
      const fieldErrors = getApiFieldErrors(error, PASSWORD_FIELDS);
      if (Object.keys(fieldErrors).length > 0) {
        setPwFieldErrors(fieldErrors);
        return;
      }
      setPwFormError(getApiErrorMessage(error));
    } finally {
      savingPasswordRef.current = false;
      setSavingPassword(false);
    }
  };

  const handleSqChange = (field) => (event) => {
    const { value } = event.target;
    setSqDraft((current) => ({ ...current, [field]: value }));
    setSqFieldErrors((current) => {
      if (!current[field]) return current;
      const next = { ...current };
      delete next[field];
      return next;
    });
    setSqFormError('');
  };

  const handleSecuritySubmit = async (event) => {
    event.preventDefault();
    if (savingSecurityRef.current) return;

    const errors = {};
    if (sqDraft.currentPassword.trim() === '') {
      errors.currentPassword = 'Current password is required';
    }
    if (!sqDraft.question) {
      errors.question = 'Choose a security question';
    }
    const answer = sqDraft.answer.trim();
    if (answer === '') {
      errors.answer = 'Your answer is required';
    } else if (answer.length > 200) {
      errors.answer = 'Answer must not exceed 200 characters';
    }

    if (Object.keys(errors).length > 0) {
      setSqFieldErrors(errors);
      return;
    }

    setSqFieldErrors({});
    setSqFormError('');
    setNotice(null);
    savingSecurityRef.current = true;
    setSavingSecurity(true);

    try {
      await updateSecurityQuestion({
        currentPassword: sqDraft.currentPassword,
        question: sqDraft.question,
        answer,
      });
      setSqDraft({ currentPassword: '', question: '', answer: '' });
      setNotice({
        tone: 'success',
        message: 'Security question updated. You can use it to reset your password if you forget it.',
      });
    } catch (error) {
      if (error.response?.status === 401) {
        logout();
        return;
      }
      const fieldErrors = getApiFieldErrors(error, SECURITY_FIELDS);
      if (Object.keys(fieldErrors).length > 0) {
        setSqFieldErrors(fieldErrors);
        return;
      }
      setSqFormError(getApiErrorMessage(error));
    } finally {
      savingSecurityRef.current = false;
      setSavingSecurity(false);
    }
  };

  return (
    <section className="cm-profile">
      <div className="cm-container">
        <header className="cm-profile__header">
          <span className="cm-eyebrow">Account</span>
          <h1>Your Profile</h1>
          <p className="cm-profile__subtitle">
            Manage your account details, password and shortcuts around ProductVerse.
          </p>
        </header>

        {notice && (
          <p
            className={`cm-profile__notice is-${notice.tone}`}
            role={notice.tone === 'error' ? 'alert' : 'status'}
          >
            {notice.message}
          </p>
        )}

        {isLoading ? (
          <ProfileSkeleton />
        ) : state.error ? (
          <ProfileState tone="error" title="We couldn't load your profile" message={state.error}>
            <div className="cm-profile__state-actions">
              <Button onClick={() => setReloadKey((key) => key + 1)}>Try again</Button>
            </div>
          </ProfileState>
        ) : (
          <>
            <div className="cm-profile__identity">
              <Avatar key={profile.profileImage || 'no-image'} profile={profile} />
              <div className="cm-profile__identity-text">
                <h2>{profile.name || profile.email}</h2>
                <p>{profile.email}</p>
                <div className="cm-profile__identity-meta">
                  <span className="cm-profile__role">{profile.role || 'USER'}</span>
                  {profile.createdAt && (
                    <span>Member since {formatDateTime(profile.createdAt)}</span>
                  )}
                </div>
              </div>
            </div>

            <div className="cm-profile__layout">
              <div className="cm-profile__forms">
                <form className="cm-profile__panel" onSubmit={handleProfileSubmit} noValidate>
                  <h2>Edit profile</h2>

                  <ProfileField
                    id="profile-name"
                    label="Full name"
                    error={profileFieldErrors.name}
                    counter={draft?.name.length ?? 0}
                    counterLimit={NAME_MAX}
                  >
                    <input
                      id="profile-name"
                      type="text"
                      value={draft?.name ?? ''}
                      onChange={handleDraftChange('name')}
                      maxLength={NAME_MAX}
                      autoComplete="name"
                      aria-invalid={Boolean(profileFieldErrors.name)}
                      aria-describedby={
                        profileFieldErrors.name ? 'profile-name-error' : undefined
                      }
                    />
                  </ProfileField>

                  <ProfileField
                    id="profile-image"
                    label="Profile image URL"
                    error={profileFieldErrors.profileImage}
                    hint="Link to an image shown as your avatar — uploads aren't supported yet."
                  >
                    <input
                      id="profile-image"
                      type="url"
                      value={draft?.profileImage ?? ''}
                      onChange={handleDraftChange('profileImage')}
                      maxLength={IMAGE_MAX}
                      placeholder="https://example.com/avatar.png"
                      aria-invalid={Boolean(profileFieldErrors.profileImage)}
                      aria-describedby={
                        profileFieldErrors.profileImage ? 'profile-image-error' : 'profile-image-hint'
                      }
                    />
                  </ProfileField>

                  {profileFormError && (
                    <p className="cm-profile__form-error" role="alert">
                      {profileFormError}
                    </p>
                  )}

                  <div className="cm-profile__actions">
                    <Button type="submit" disabled={savingProfile || !isDirty}>
                      {savingProfile ? 'Saving…' : 'Save changes'}
                    </Button>
                  </div>
                  <p className="cm-profile__panel-note">
                    Your email address can't be changed — it's shown under Account details.
                  </p>
                </form>

                <form className="cm-profile__panel" onSubmit={handlePasswordSubmit} noValidate>
                  <h2>Change password</h2>

                  <ProfileField
                    id="profile-current-password"
                    label="Current password"
                    error={pwFieldErrors.currentPassword}
                  >
                    <input
                      id="profile-current-password"
                      type="password"
                      value={pwDraft.currentPassword}
                      onChange={handlePwChange('currentPassword')}
                      autoComplete="current-password"
                      aria-invalid={Boolean(pwFieldErrors.currentPassword)}
                      aria-describedby={
                        pwFieldErrors.currentPassword
                          ? 'profile-current-password-error'
                          : undefined
                      }
                    />
                  </ProfileField>

                  <ProfileField
                    id="profile-new-password"
                    label="New password"
                    error={pwFieldErrors.newPassword}
                    hint={`${PASSWORD_MIN}–${PASSWORD_MAX} characters.`}
                  >
                    <input
                      id="profile-new-password"
                      type="password"
                      value={pwDraft.newPassword}
                      onChange={handlePwChange('newPassword')}
                      maxLength={PASSWORD_MAX}
                      autoComplete="new-password"
                      aria-invalid={Boolean(pwFieldErrors.newPassword)}
                      aria-describedby={
                        pwFieldErrors.newPassword ? 'profile-new-password-error' : 'profile-new-password-hint'
                      }
                    />
                  </ProfileField>

                  {pwFormError && (
                    <p className="cm-profile__form-error" role="alert">
                      {pwFormError}
                    </p>
                  )}

                  <div className="cm-profile__actions">
                    <Button type="submit" disabled={savingPassword}>
                      {savingPassword ? 'Updating…' : 'Update password'}
                    </Button>
                  </div>
                </form>

                <form className="cm-profile__panel" onSubmit={handleSecuritySubmit} noValidate>
                  <h2>Password recovery</h2>
                  <p className="cm-profile__panel-note">
                    Your security question lets you reset your password from the sign-in page if
                    you ever forget it.
                  </p>

                  <ProfileField
                    id="profile-sq-current-password"
                    label="Current password"
                    error={sqFieldErrors.currentPassword}
                  >
                    <input
                      id="profile-sq-current-password"
                      type="password"
                      value={sqDraft.currentPassword}
                      onChange={handleSqChange('currentPassword')}
                      autoComplete="current-password"
                      aria-invalid={Boolean(sqFieldErrors.currentPassword)}
                      aria-describedby={
                        sqFieldErrors.currentPassword
                          ? 'profile-sq-current-password-error'
                          : undefined
                      }
                    />
                  </ProfileField>

                  <ProfileField
                    id="profile-sq-question"
                    label="Security question"
                    error={sqFieldErrors.question}
                  >
                    <select
                      id="profile-sq-question"
                      value={sqDraft.question}
                      onChange={handleSqChange('question')}
                      aria-invalid={Boolean(sqFieldErrors.question)}
                      aria-describedby={
                        sqFieldErrors.question ? 'profile-sq-question-error' : undefined
                      }
                    >
                      <option value="">Select a question</option>
                      {SECURITY_QUESTIONS.map((question) => (
                        <option key={question} value={question}>
                          {question}
                        </option>
                      ))}
                    </select>
                  </ProfileField>

                  <ProfileField
                    id="profile-sq-answer"
                    label="Your answer"
                    error={sqFieldErrors.answer}
                    hint="Case is ignored, so “Delhi” and “delhi” both work."
                  >
                    <input
                      id="profile-sq-answer"
                      type="text"
                      value={sqDraft.answer}
                      onChange={handleSqChange('answer')}
                      maxLength={200}
                      autoComplete="off"
                      aria-invalid={Boolean(sqFieldErrors.answer)}
                      aria-describedby={
                        sqFieldErrors.answer ? 'profile-sq-answer-error' : 'profile-sq-answer-hint'
                      }
                    />
                  </ProfileField>

                  {sqFormError && (
                    <p className="cm-profile__form-error" role="alert">
                      {sqFormError}
                    </p>
                  )}

                  <div className="cm-profile__actions">
                    <Button type="submit" disabled={savingSecurity}>
                      {savingSecurity ? 'Saving…' : 'Save security question'}
                    </Button>
                  </div>
                </form>
              </div>

              <aside className="cm-profile__side">
                <section className="cm-profile__panel">
                  <h2>Account details</h2>
                  <dl className="cm-profile__details">
                    <div>
                      <dt>Username</dt>
                      <dd>{profile.username || '—'}</dd>
                    </div>
                    <div>
                      <dt>Email</dt>
                      <dd>{profile.email || '—'}</dd>
                    </div>
                    <div>
                      <dt>Role</dt>
                      <dd>{profile.role || '—'}</dd>
                    </div>
                    <div>
                      <dt>Member since</dt>
                      <dd>{formatDateTime(profile.createdAt)}</dd>
                    </div>
                    <div>
                      <dt>Last updated</dt>
                      <dd>{formatDateTime(profile.updatedAt)}</dd>
                    </div>
                  </dl>
                </section>

                <section className="cm-profile__panel">
                  <h2>Quick links</h2>
                  <ul className="cm-profile__links">
                    {QUICK_LINKS.map((link) => (
                      <li key={link.to}>
                        <Link to={link.to}>
                          <strong>{link.label}</strong>
                          <span>{link.description}</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </section>
              </aside>
            </div>
          </>
        )}
      </div>
    </section>
  );
}

export default ProfilePage;


