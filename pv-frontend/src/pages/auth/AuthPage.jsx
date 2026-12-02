import { useLayoutEffect, useRef, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import Button from '../../components/common/Button';
import SessionLoading from '../../components/auth/SessionLoading';
import { useAuth } from '../../context/AuthContext';
import { getApiErrorMessage, getApiFieldErrors } from '../../utils/apiError';
import { getLandingRoute, getRedirectTarget } from '../../utils/redirect';
import { SECURITY_QUESTIONS } from '../../utils/securityQuestions';
import './AuthPage.css';

const INITIAL_LOGIN = { identifier: '', password: '' };
const INITIAL_SIGNUP = {
  username: '',
  email: '',
  password: '',
  confirmPassword: '',
  securityQuestion: '',
  securityAnswer: '',
};
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const USERNAME_PATTERN = /^[A-Za-z0-9._-]+$/;

const ROLES = {
  CUSTOMER: {
    key: 'CUSTOMER',
    tab: 'User',
    eyebrow: 'Welcome back',
    title: 'User sign in',
    subtitle: 'Use your email address or username to continue.',
    identifierLabel: 'Email or username',
    badge: 'ProductVerse account',
    asideTitle: 'Your designs, orders and community — in one place.',
    asideText:
      'Sign in to publish designs, keep track of every order and pick up right where you left off.',
    points: [
      'Save and publish designs from the Design Studio',
      'Follow orders from checkout to delivery',
      'Like, comment and remix community creations',
    ],
    wrongRole:
      "This account isn't a customer account. Use the Brand or Admin tab to sign in.",
  },
  BRAND: {
    key: 'BRAND',
    tab: 'Brand',
    eyebrow: 'Brand partner',
    title: 'Brand sign in',
    subtitle: 'For brand accounts. Customers sign in from the User tab.',
    identifierLabel: 'Brand email or username',
    badge: 'Brand dashboard',
    asideTitle: 'Your products, orders and analytics — in one place.',
    asideText:
      'Sign in with your brand account to publish approved products, fulfil orders, manage inventory and track your sales.',
    points: [
      'Publish products once an admin approves them',
      'Fulfil your own order items and manage stock',
      'Watch revenue, approvals and reviews in one place',
    ],
    wrongRole:
      "This account isn't a brand account. Use the User tab if you're a customer.",
  },
  ADMIN: {
    key: 'ADMIN',
    tab: 'Admin',
    eyebrow: 'Administrator',
    title: 'Admin sign in',
    subtitle: 'Platform administration access only.',
    identifierLabel: 'Admin email or username',
    badge: 'Platform administration',
    asideTitle: 'Run the whole marketplace from here.',
    asideText:
      'Sign in with the administrator account provisioned for the platform to review brands and products, manage orders, payments, users and settings.',
    points: [
      'Review brand applications and product approvals',
      'Manage customers, orders, payments and reports',
      'Moderate community content and platform settings',
    ],
    wrongRole: "This account isn't an administrator account.",
  },
};

const ROLE_ORDER = ['CUSTOMER', 'BRAND', 'ADMIN'];

function PasswordInput({ id, name, label, value, error, autoComplete, placeholder, onChange, visible, onToggle }) {
  return (
    <div className="cm-field">
      <label className="cm-field__label" htmlFor={id}>
        {label}
      </label>
      <div className="cm-field__control">
        <input
          id={id}
          name={name}
          type={visible ? 'text' : 'password'}
          className={`cm-field__input ${error ? 'is-invalid' : ''}`}
          value={value}
          onChange={onChange}
          autoComplete={autoComplete}
          maxLength={72}
          placeholder={placeholder}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : undefined}
        />
        <button
          type="button"
          className="cm-field__toggle"
          onClick={onToggle}
          aria-label={visible ? 'Hide password' : 'Show password'}
        >
          {visible ? (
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
      {error && (
        <p className="cm-field__error" id={`${id}-error`}>
          {error}
        </p>
      )}
    </div>
  );
}

function AuthAlert({ children }) {
  return (
    <div className="cm-auth__alert" role="alert">
      <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7.5v5M12 16.2v.3" strokeLinecap="round" />
      </svg>
      <span>{children}</span>
    </div>
  );
}

function validateLogin(form) {
  const errors = {};
  if (!form.identifier.trim()) {
    errors.identifier = 'Email or username is required';
  }
  if (!form.password) {
    errors.password = 'Password is required';
  }
  return errors;
}

function validateSignup(form) {
  const errors = {};
  const username = form.username.trim();
  const email = form.email.trim();

  if (!username) {
    errors.username = 'Username is required';
  } else if (username.length < 3 || username.length > 30) {
    errors.username = 'Username must be between 3 and 30 characters';
  } else if (!USERNAME_PATTERN.test(username)) {
    errors.username = 'Use only letters, numbers, dots, underscores and hyphens';
  }

  if (!email) {
    errors.email = 'Email is required';
  } else if (!EMAIL_PATTERN.test(email)) {
    errors.email = 'Email must be valid';
  } else if (email.length > 255) {
    errors.email = 'Email must not exceed 255 characters';
  }

  if (!form.password) {
    errors.password = 'Password is required';
  } else if (form.password.length < 8 || form.password.length > 72) {
    errors.password = 'Password must be between 8 and 72 characters';
  }

  if (!form.confirmPassword) {
    errors.confirmPassword = 'Please confirm your password';
  } else if (form.confirmPassword !== form.password) {
    errors.confirmPassword = 'Passwords do not match';
  }

  if (!form.securityQuestion) {
    errors.securityQuestion = 'Choose a security question';
  }

  if (!form.securityAnswer.trim()) {
    errors.securityAnswer = 'Your answer is required';
  } else if (form.securityAnswer.trim().length > 200) {
    errors.securityAnswer = 'Answer must not exceed 200 characters';
  }

  return errors;
}

function AuthPage({ initialRole = 'CUSTOMER', initialMode = 'login' }) {
  const { login, register, logout, user, isAuthenticated, isInitializing } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [role, setRole] = useState(ROLES[initialRole] ? initialRole : 'CUSTOMER');
  const [mode, setMode] = useState(initialMode === 'signup' ? 'signup' : 'login');
  const [spinNonce, setSpinNonce] = useState(0);

  const [loginForm, setLoginForm] = useState(INITIAL_LOGIN);
  const [loginErrors, setLoginErrors] = useState({});
  const [loginFormError, setLoginFormError] = useState('');
  const [loggingIn, setLoggingIn] = useState(false);
  const [showLoginPassword, setShowLoginPassword] = useState(false);

  const [signupForm, setSignupForm] = useState(INITIAL_SIGNUP);
  const [signupErrors, setSignupErrors] = useState({});
  const [signupFormError, setSignupFormError] = useState('');
  const [signingUp, setSigningUp] = useState(false);
  const [showSignupPassword, setShowSignupPassword] = useState(false);

  const frontRef = useRef(null);
  const backRef = useRef(null);
  const [faceHeight, setFaceHeight] = useState(0);

  useLayoutEffect(() => {
    const face = mode === 'signup' ? backRef.current : frontRef.current;
    if (!face) {
      return undefined;
    }
    const update = () => setFaceHeight(face.offsetHeight);
    update();
    const observer = new ResizeObserver(update);
    observer.observe(face);
    return () => observer.disconnect();
  }, [mode, role, spinNonce]);

  const copy = ROLES[role];
  const redirectTo = getRedirectTarget(location.state?.from);

  if (isInitializing) {
    return <SessionLoading />;
  }

  if (isAuthenticated) {
    return (
      <Navigate
        to={location.state?.from ? redirectTo : getLandingRoute(user?.role)}
        replace
      />
    );
  }

  const selectRole = (nextRole) => {
    if (nextRole === role) {
      return;
    }
    setRole(nextRole);
    setLoginErrors({});
    setLoginFormError('');
    setSignupErrors({});
    setSignupFormError('');
    if (mode === 'signup') {
      // Coming back from the sign-up face flips vertically; a role change while
      // already on the sign-in face flips horizontally.
      setMode('login');
    } else {
      setSpinNonce((value) => value + 1);
    }
  };

  const openSignup = () => {
    setSignupErrors({});
    setSignupFormError('');
    setMode('signup');
  };

  const closeSignup = () => {
    setLoginErrors({});
    setLoginFormError('');
    setMode('login');
  };

  const handleLoginChange = (event) => {
    const { name, value } = event.target;
    setLoginForm((current) => ({ ...current, [name]: value }));
    setLoginErrors((current) => ({ ...current, [name]: undefined }));
    setLoginFormError('');
  };

  const handleLoginSubmit = async (event) => {
    event.preventDefault();

    const nextErrors = validateLogin(loginForm);
    setLoginErrors(nextErrors);
    setLoginFormError('');
    if (Object.keys(nextErrors).length > 0) {
      return;
    }

    setLoggingIn(true);
    try {
      const session = await login({
        emailOrUsername: loginForm.identifier.trim(),
        password: loginForm.password,
      });
      if (session?.role !== role) {
        logout();
        setLoginFormError(copy.wrongRole);
        return;
      }
      navigate(
        location.state?.from ? redirectTo : getLandingRoute(session.role),
        { replace: true },
      );
    } catch (error) {
      const fieldErrors = getApiFieldErrors(error, ['identifier', 'password']);
      if (Object.keys(fieldErrors).length > 0) {
        setLoginErrors(fieldErrors);
      } else {
        setLoginFormError(getApiErrorMessage(error));
      }
    } finally {
      setLoggingIn(false);
    }
  };

  const handleSignupChange = (event) => {
    const { name, value } = event.target;
    setSignupForm((current) => ({ ...current, [name]: value }));
    setSignupErrors((current) => ({ ...current, [name]: undefined }));
    setSignupFormError('');
  };

  const handleSignupSubmit = async (event) => {
    event.preventDefault();

    const nextErrors = validateSignup(signupForm);
    setSignupErrors(nextErrors);
    setSignupFormError('');
    if (Object.keys(nextErrors).length > 0) {
      return;
    }

    const username = signupForm.username.trim();
    setSigningUp(true);
    try {
      const session = await register({
        name: username,
        username,
        email: signupForm.email.trim(),
        password: signupForm.password,
        confirmPassword: signupForm.confirmPassword,
        securityQuestion: signupForm.securityQuestion,
        securityAnswer: signupForm.securityAnswer.trim(),
      });
      navigate(
        location.state?.from ? redirectTo : getLandingRoute(session?.role),
        { replace: true },
      );
    } catch (error) {
      const fieldErrors = getApiFieldErrors(error, [
        'username',
        'email',
        'password',
        'confirmPassword',
        'securityQuestion',
        'securityAnswer',
      ]);
      if (Object.keys(fieldErrors).length > 0) {
        setSignupErrors(fieldErrors);
      } else {
        setSignupFormError(getApiErrorMessage(error));
      }
    } finally {
      setSigningUp(false);
    }
  };

  const asidePanel = (
    <aside className="cm-auth__aside" aria-hidden="true">
      <span className="cm-auth__aside-badge">{copy.badge}</span>
      <h2 className="cm-auth__aside-title">{copy.asideTitle}</h2>
      <p className="cm-auth__aside-text">{copy.asideText}</p>
      <ul className="cm-auth__points">
        {copy.points.map((point) => (
          <li key={point}>{point}</li>
        ))}
      </ul>
    </aside>
  );

  return (
    <section className="cm-auth">
      <div className="cm-container">
        <div className="cm-auth__toolbar" role="tablist" aria-label="Choose account type">
          {ROLE_ORDER.map((roleKey) => (
            <button
              key={roleKey}
              type="button"
              role="tab"
              aria-selected={role === roleKey}
              className={`cm-auth__role ${role === roleKey ? 'is-active' : ''}`}
              onClick={() => selectRole(roleKey)}
            >
              {ROLES[roleKey].tab}
            </button>
          ))}
        </div>

        <div className="cm-auth__flipwrap">
          <div
            key={spinNonce}
            className={`cm-auth__spin ${spinNonce > 0 ? 'cm-auth__spin--enter' : ''}`}
          >
            <div
              className={`cm-auth__flip ${mode === 'signup' ? 'is-signup' : ''}`}
              style={faceHeight ? { height: `${faceHeight}px` } : undefined}
            >
              <div
                className="cm-auth__face cm-auth__face--front"
                ref={frontRef}
                inert={mode === 'signup' ? true : undefined}
              >
                <div className="cm-auth__grid">
                  {asidePanel}
                  <div className="cm-auth__panel">
                  <div className="cm-auth__card">
                    <span className="cm-eyebrow">{copy.eyebrow}</span>
                    <h1 className="cm-auth__title">{copy.title}</h1>
                    <p className="cm-auth__subtitle">{copy.subtitle}</p>

                    {loginFormError && <AuthAlert>{loginFormError}</AuthAlert>}

                    <form className="cm-auth__form" onSubmit={handleLoginSubmit} noValidate>
                      <div className="cm-field">
                        <label className="cm-field__label" htmlFor="auth-identifier">
                          {copy.identifierLabel}
                        </label>
                        <input
                          id="auth-identifier"
                          name="identifier"
                          type="text"
                          className={`cm-field__input ${loginErrors.identifier ? 'is-invalid' : ''}`}
                          value={loginForm.identifier}
                          onChange={handleLoginChange}
                          autoComplete="username"
                          placeholder="you@example.com or your username"
                          aria-invalid={Boolean(loginErrors.identifier)}
                          aria-describedby={
                            loginErrors.identifier ? 'auth-identifier-error' : undefined
                          }
                        />
                        {loginErrors.identifier && (
                          <p className="cm-field__error" id="auth-identifier-error">
                            {loginErrors.identifier}
                          </p>
                        )}
                      </div>

                      <PasswordInput
                        id="auth-login-password"
                        name="password"
                        label="Password"
                        value={loginForm.password}
                        error={loginErrors.password}
                        autoComplete="current-password"
                        placeholder="Your password"
                        onChange={handleLoginChange}
                        visible={showLoginPassword}
                        onToggle={() => setShowLoginPassword((visible) => !visible)}
                      />

                      <p className="cm-auth__helper">
                        <Link to="/forgot-password">Forgot your password?</Link>
                      </p>

                      <Button
                        type="submit"
                        variant="primary"
                        size="lg"
                        className="cm-auth__submit"
                        disabled={loggingIn}
                      >
                        {loggingIn ? (
                          <>
                            <span className="cm-auth__spinner" aria-hidden="true" />
                            Signing in…
                          </>
                        ) : (
                          'Sign in'
                        )}
                      </Button>
                    </form>

                    {role === 'CUSTOMER' && (
                      <p className="cm-auth__switch">
                        New to ProductVerse?{' '}
                        <button type="button" className="cm-auth__linkish" onClick={openSignup}>
                          Create an account
                        </button>
                      </p>
                    )}

                    {role === 'BRAND' && (
                      <p className="cm-auth__switch">
                        Selling your own products?{' '}
                        <Link to="/brand/register">Apply for a brand account</Link>
                      </p>
                    )}

                    {role === 'ADMIN' && (
                      <p className="cm-auth__switch">
                        Admin accounts are provisioned by the platform — there is no self sign-up.
                      </p>
                    )}
                  </div>
                  </div>
                </div>
              </div>

              <div
                className="cm-auth__face cm-auth__face--back"
                ref={backRef}
                inert={mode === 'signup' ? undefined : true}
              >
                <div className="cm-auth__grid">
                  {asidePanel}
                  <div className="cm-auth__panel">
                  <div className="cm-auth__card">
                    <span className="cm-eyebrow">Get started</span>
                    <h1 className="cm-auth__title">Create your account</h1>
                    <p className="cm-auth__subtitle">
                      Pick a username — it is what you will use to sign in, alongside your email.
                    </p>

                    {signupFormError && <AuthAlert>{signupFormError}</AuthAlert>}

                    <form className="cm-auth__form" onSubmit={handleSignupSubmit} noValidate>
                      <div className="cm-field">
                        <label className="cm-field__label" htmlFor="auth-username">
                          Username
                        </label>
                        <input
                          id="auth-username"
                          name="username"
                          type="text"
                          className={`cm-field__input ${signupErrors.username ? 'is-invalid' : ''}`}
                          value={signupForm.username}
                          onChange={handleSignupChange}
                          autoComplete="username"
                          maxLength={30}
                          placeholder="e.g. alexdesigns"
                          aria-invalid={Boolean(signupErrors.username)}
                          aria-describedby={signupErrors.username ? 'auth-username-error' : undefined}
                        />
                        {signupErrors.username && (
                          <p className="cm-field__error" id="auth-username-error">
                            {signupErrors.username}
                          </p>
                        )}
                      </div>

                      <div className="cm-field">
                        <label className="cm-field__label" htmlFor="auth-email">
                          Email
                        </label>
                        <input
                          id="auth-email"
                          name="email"
                          type="email"
                          className={`cm-field__input ${signupErrors.email ? 'is-invalid' : ''}`}
                          value={signupForm.email}
                          onChange={handleSignupChange}
                          autoComplete="email"
                          maxLength={255}
                          placeholder="you@example.com"
                          aria-invalid={Boolean(signupErrors.email)}
                          aria-describedby={signupErrors.email ? 'auth-email-error' : undefined}
                        />
                        {signupErrors.email && (
                          <p className="cm-field__error" id="auth-email-error">
                            {signupErrors.email}
                          </p>
                        )}
                      </div>

                      <PasswordInput
                        id="auth-signup-password"
                        name="password"
                        label="Password"
                        value={signupForm.password}
                        error={signupErrors.password}
                        autoComplete="new-password"
                        placeholder="At least 8 characters"
                        onChange={handleSignupChange}
                        visible={showSignupPassword}
                        onToggle={() => setShowSignupPassword((visible) => !visible)}
                      />

                      <PasswordInput
                        id="auth-confirm-password"
                        name="confirmPassword"
                        label="Confirm password"
                        value={signupForm.confirmPassword}
                        error={signupErrors.confirmPassword}
                        autoComplete="new-password"
                        placeholder="Repeat your password"
                        onChange={handleSignupChange}
                        visible={showSignupPassword}
                        onToggle={() => setShowSignupPassword((visible) => !visible)}
                      />

                      <div className="cm-field">
                        <label className="cm-field__label" htmlFor="auth-security-question">
                          Security question
                        </label>
                        <select
                          id="auth-security-question"
                          name="securityQuestion"
                          className={`cm-field__select ${signupErrors.securityQuestion ? 'is-invalid' : ''}`}
                          value={signupForm.securityQuestion}
                          onChange={handleSignupChange}
                          aria-invalid={Boolean(signupErrors.securityQuestion)}
                          aria-describedby={
                            signupErrors.securityQuestion
                              ? 'auth-security-question-error'
                              : undefined
                          }
                        >
                          <option value="">Select a question…</option>
                          {SECURITY_QUESTIONS.map((question) => (
                            <option key={question} value={question}>
                              {question}
                            </option>
                          ))}
                        </select>
                        {signupErrors.securityQuestion && (
                          <p className="cm-field__error" id="auth-security-question-error">
                            {signupErrors.securityQuestion}
                          </p>
                        )}
                      </div>

                      <div className="cm-field">
                        <label className="cm-field__label" htmlFor="auth-security-answer">
                          Your answer
                        </label>
                        <input
                          id="auth-security-answer"
                          name="securityAnswer"
                          type="text"
                          className={`cm-field__input ${signupErrors.securityAnswer ? 'is-invalid' : ''}`}
                          value={signupForm.securityAnswer}
                          onChange={handleSignupChange}
                          autoComplete="off"
                          maxLength={200}
                          placeholder="Answer for password recovery"
                          aria-invalid={Boolean(signupErrors.securityAnswer)}
                          aria-describedby={
                            signupErrors.securityAnswer ? 'auth-security-answer-error' : undefined
                          }
                        />
                        <p className="cm-field__hint">
                          You will need this answer to reset your password if you forget it.
                        </p>
                        {signupErrors.securityAnswer && (
                          <p className="cm-field__error" id="auth-security-answer-error">
                            {signupErrors.securityAnswer}
                          </p>
                        )}
                      </div>

                      <Button
                        type="submit"
                        variant="primary"
                        size="lg"
                        className="cm-auth__submit"
                        disabled={signingUp}
                      >
                        {signingUp ? (
                          <>
                            <span className="cm-auth__spinner" aria-hidden="true" />
                            Creating account…
                          </>
                        ) : (
                          'Create account'
                        )}
                      </Button>
                    </form>

                    <p className="cm-auth__switch">
                      Already have an account?{' '}
                      <button type="button" className="cm-auth__linkish" onClick={closeSignup}>
                        Sign in
                      </button>
                    </p>

                    <p className="cm-auth__switch">
                      Selling your own products?{' '}
                      <Link to="/brand/register">Apply for a brand account</Link>
                    </p>
                  </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default AuthPage;
