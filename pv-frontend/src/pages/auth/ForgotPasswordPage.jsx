import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import Button from '../../components/common/Button';
import SessionLoading from '../../components/auth/SessionLoading';
import { useAuth } from '../../context/AuthContext';
import { fetchSecurityQuestion, resetPassword } from '../../services/auth';
import { getApiErrorMessage } from '../../utils/apiError';
import { getLandingRoute } from '../../utils/redirect';
import './AuthPage.css';

function ForgotPasswordPage() {
  const { isAuthenticated, isInitializing, user } = useAuth();
  const navigate = useNavigate();

  const [step, setStep] = useState('identify');
  const [identifier, setIdentifier] = useState('');
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);

  const handleIdentify = async (event) => {
    event.preventDefault();
    const value = identifier.trim();
    if (!value) {
      setErrors({ identifier: 'Enter your email or username' });
      return;
    }

    setErrors({});
    setFormError('');
    setSubmitting(true);
    try {
      const fetchedQuestion = await fetchSecurityQuestion(value);
      setQuestion(fetchedQuestion);
      setStep('answer');
    } catch (error) {
      setFormError(getApiErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  };

  const handleReset = async (event) => {
    event.preventDefault();

    const nextErrors = {};
    if (!answer.trim()) {
      nextErrors.answer = 'Your answer is required';
    }
    if (!newPassword) {
      nextErrors.newPassword = 'New password is required';
    } else if (newPassword.length < 8 || newPassword.length > 72) {
      nextErrors.newPassword = 'Password must be between 8 and 72 characters';
    }
    if (!confirmPassword) {
      nextErrors.confirmPassword = 'Please confirm your new password';
    } else if (confirmPassword !== newPassword) {
      nextErrors.confirmPassword = 'Passwords do not match';
    }

    setErrors(nextErrors);
    setFormError('');
    if (Object.keys(nextErrors).length > 0) {
      return;
    }

    setSubmitting(true);
    try {
      await resetPassword({
        identifier: identifier.trim(),
        answer: answer.trim(),
        newPassword,
        confirmPassword,
      });
      setDone(true);
    } catch (error) {
      setFormError(getApiErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  };

  if (isInitializing) {
    return <SessionLoading />;
  }

  if (isAuthenticated) {
    return <Navigate to={getLandingRoute(user?.role)} replace />;
  }

  const backToIdentify = () => {
    setStep('identify');
    setAnswer('');
    setNewPassword('');
    setConfirmPassword('');
    setErrors({});
    setFormError('');
  };

  return (
    <section className="cm-auth">
      <div className="cm-container cm-auth__grid">
        <aside className="cm-auth__aside" aria-hidden="true">
          <span className="cm-auth__aside-badge">Account recovery</span>
          <h2 className="cm-auth__aside-title">Locked out? Get back in with your security answer.</h2>
          <p className="cm-auth__aside-text">
            Every ProductVerse account has a security question. Answer it to set a new password —
            no email link required.
          </p>
          <ul className="cm-auth__points">
            <li>Enter the email or username you signed up with</li>
            <li>Answer the security question you chose at sign-up</li>
            <li>Choose a new password and sign in again</li>
          </ul>
        </aside>

        <div className="cm-auth__card">
          <span className="cm-eyebrow">Password recovery</span>
          <h1 className="cm-auth__title">Reset your password</h1>

          {done ? (
            <>
              <p className="cm-auth__subtitle">
                Your password has been changed. You can now sign in with your new password.
              </p>
              <div className="cm-auth__form">
                <Button
                  type="button"
                  variant="primary"
                  size="lg"
                  className="cm-auth__submit"
                  onClick={() => navigate('/login')}
                >
                  Back to sign in
                </Button>
              </div>
            </>
          ) : (
            <>
              <p className="cm-auth__subtitle">
                {step === 'identify'
                  ? 'Tell us which account to recover.'
                  : 'Answer your security question to set a new password.'}
              </p>

              {formError && (
                <div className="cm-auth__alert" role="alert">
                  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                    <circle cx="12" cy="12" r="9" />
                    <path d="M12 7.5v5M12 16.2v.3" strokeLinecap="round" />
                  </svg>
                  <span>{formError}</span>
                </div>
              )}

              {step === 'identify' ? (
                <form className="cm-auth__form" onSubmit={handleIdentify} noValidate>
                  <div className="cm-field">
                    <label className="cm-field__label" htmlFor="recovery-identifier">
                      Email or username
                    </label>
                    <input
                      id="recovery-identifier"
                      name="identifier"
                      type="text"
                      className={`cm-field__input ${errors.identifier ? 'is-invalid' : ''}`}
                      value={identifier}
                      onChange={(event) => {
                        setIdentifier(event.target.value);
                        setErrors({});
                        setFormError('');
                      }}
                      autoComplete="username"
                      placeholder="you@example.com or your username"
                      aria-invalid={Boolean(errors.identifier)}
                      aria-describedby={errors.identifier ? 'recovery-identifier-error' : undefined}
                    />
                    {errors.identifier && (
                      <p className="cm-field__error" id="recovery-identifier-error">
                        {errors.identifier}
                      </p>
                    )}
                  </div>

                  <Button
                    type="submit"
                    variant="primary"
                    size="lg"
                    className="cm-auth__submit"
                    disabled={submitting}
                  >
                    {submitting ? (
                      <>
                        <span className="cm-auth__spinner" aria-hidden="true" />
                        Looking up account…
                      </>
                    ) : (
                      'Continue'
                    )}
                  </Button>
                </form>
              ) : (
                <form className="cm-auth__form" onSubmit={handleReset} noValidate>
                  <div className="cm-field">
                    <span className="cm-field__label">Security question</span>
                    <p className="cm-auth__question">{question}</p>
                  </div>

                  <div className="cm-field">
                    <label className="cm-field__label" htmlFor="recovery-answer">
                      Your answer
                    </label>
                    <input
                      id="recovery-answer"
                      name="answer"
                      type="text"
                      className={`cm-field__input ${errors.answer ? 'is-invalid' : ''}`}
                      value={answer}
                      onChange={(event) => {
                        setAnswer(event.target.value);
                        setErrors((current) => ({ ...current, answer: undefined }));
                        setFormError('');
                      }}
                      autoComplete="off"
                      placeholder="The answer you set at sign-up"
                      aria-invalid={Boolean(errors.answer)}
                      aria-describedby={errors.answer ? 'recovery-answer-error' : undefined}
                    />
                    {errors.answer && (
                      <p className="cm-field__error" id="recovery-answer-error">
                        {errors.answer}
                      </p>
                    )}
                  </div>

                  <div className="cm-field">
                    <label className="cm-field__label" htmlFor="recovery-new-password">
                      New password
                    </label>
                    <div className="cm-field__control">
                      <input
                        id="recovery-new-password"
                        name="newPassword"
                        type={showPassword ? 'text' : 'password'}
                        className={`cm-field__input ${errors.newPassword ? 'is-invalid' : ''}`}
                        value={newPassword}
                        onChange={(event) => {
                          setNewPassword(event.target.value);
                          setErrors((current) => ({ ...current, newPassword: undefined }));
                          setFormError('');
                        }}
                        autoComplete="new-password"
                        maxLength={72}
                        placeholder="At least 8 characters"
                        aria-invalid={Boolean(errors.newPassword)}
                        aria-describedby={errors.newPassword ? 'recovery-new-password-error' : undefined}
                      />
                      <button
                        type="button"
                        className="cm-field__toggle"
                        onClick={() => setShowPassword((visible) => !visible)}
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                      >
                        {showPassword ? (
                          <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                            <path d="M4 4l16 16M10.6 6.1A9.9 9.9 0 0 1 12 6c6 0 9.5 6 9.5 6a17.6 17.6 0 0 1-3 3.6M6.3 6.9C4 8.6 2.5 12 2.5 12S6 18 12 18c1.5 0 2.8-.4 4-1M9.9 9.9a3 3 0 0 0 4.2 4.2" strokeLinecap="round" strokeLinejoin="round" />
                          </svg>
                        ) : (
                          <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                            <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z" strokeLinejoin="round" />
                            <circle cx="12" cy="12" r="3" />
                          </svg>
                        )}
                      </button>
                    </div>
                    {errors.newPassword && (
                      <p className="cm-field__error" id="recovery-new-password-error">
                        {errors.newPassword}
                      </p>
                    )}
                  </div>

                  <div className="cm-field">
                    <label className="cm-field__label" htmlFor="recovery-confirm-password">
                      Confirm new password
                    </label>
                    <input
                      id="recovery-confirm-password"
                      name="confirmPassword"
                      type={showPassword ? 'text' : 'password'}
                      className={`cm-field__input ${errors.confirmPassword ? 'is-invalid' : ''}`}
                      value={confirmPassword}
                      onChange={(event) => {
                        setConfirmPassword(event.target.value);
                        setErrors((current) => ({ ...current, confirmPassword: undefined }));
                        setFormError('');
                      }}
                      autoComplete="new-password"
                      maxLength={72}
                      placeholder="Repeat your new password"
                      aria-invalid={Boolean(errors.confirmPassword)}
                      aria-describedby={
                        errors.confirmPassword ? 'recovery-confirm-password-error' : undefined
                      }
                    />
                    {errors.confirmPassword && (
                      <p className="cm-field__error" id="recovery-confirm-password-error">
                        {errors.confirmPassword}
                      </p>
                    )}
                  </div>

                  <Button
                    type="submit"
                    variant="primary"
                    size="lg"
                    className="cm-auth__submit"
                    disabled={submitting}
                  >
                    {submitting ? (
                      <>
                        <span className="cm-auth__spinner" aria-hidden="true" />
                        Resetting password…
                      </>
                    ) : (
                      'Reset password'
                    )}
                  </Button>

                  <p className="cm-auth__helper">
                    <button type="button" className="cm-auth__linkish" onClick={backToIdentify}>
                      Use a different account
                    </button>
                  </p>
                </form>
              )}

              <p className="cm-auth__switch">
                Remembered it? <Link to="/login">Sign in</Link>
              </p>
            </>
          )}
        </div>
      </div>
    </section>
  );
}

export default ForgotPasswordPage;
