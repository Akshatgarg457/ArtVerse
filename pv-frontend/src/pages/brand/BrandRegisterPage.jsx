import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import Button from '../../components/common/Button';
import SessionLoading from '../../components/auth/SessionLoading';
import { useAuth } from '../../context/AuthContext';
import { registerBrand } from '../../services/brand';
import { storeToken } from '../../services/tokenStorage';
import { getApiErrorMessage, getApiFieldErrors } from '../../utils/apiError';
import { SECURITY_QUESTIONS } from '../../utils/securityQuestions';
import './BrandRegisterPage.css';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const USERNAME_PATTERN = /^[A-Za-z0-9._-]+$/;

const BRAND_CATEGORIES = [
  'Fashion & Apparel',
  'Footwear',
  'Watches & Accessories',
  'Bags & Luggage',
  'Art & Design',
  'Home & Living',
  'Beauty & Personal Care',
  'Sports & Outdoors',
  'Electronics',
  'Other',
];

const INITIAL_FORM = {
  brandName: '',
  ownerName: '',
  username: '',
  businessEmail: '',
  contactNumber: '',
  description: '',
  logoUrl: '',
  websiteUrl: '',
  businessAddress: '',
  businessRegistrationInfo: '',
  brandCategory: '',
  password: '',
  confirmPassword: '',
  securityQuestion: '',
  securityAnswer: '',
};

const FIELD_NAMES = Object.keys(INITIAL_FORM);

function validate(form) {
  const errors = {};
  const brandName = form.brandName.trim();
  const ownerName = form.ownerName.trim();
  const businessEmail = form.businessEmail.trim();

  if (!brandName) errors.brandName = 'Brand name is required';
  else if (brandName.length < 2 || brandName.length > 150) errors.brandName = 'Brand name must be 2–150 characters';

  if (!ownerName) errors.ownerName = 'Owner name is required';
  else if (ownerName.length < 2 || ownerName.length > 150) errors.ownerName = 'Owner name must be 2–150 characters';

  const username = form.username.trim();
  if (!username) errors.username = 'Username is required';
  else if (username.length < 3 || username.length > 30) errors.username = 'Username must be 3–30 characters';
  else if (!USERNAME_PATTERN.test(username)) {
    errors.username = 'Use only letters, numbers, dots, underscores and hyphens';
  }

  if (!businessEmail) errors.businessEmail = 'Business email is required';
  else if (!EMAIL_PATTERN.test(businessEmail)) errors.businessEmail = 'Enter a valid business email';

  if (form.contactNumber && form.contactNumber.length > 30) {
    errors.contactNumber = 'Contact number must not exceed 30 characters';
  }

  if (form.description.length > 5000) errors.description = 'Description must not exceed 5000 characters';
  if (form.logoUrl.length > 500) errors.logoUrl = 'Logo URL must not exceed 500 characters';
  if (form.websiteUrl.length > 500) errors.websiteUrl = 'Website URL must not exceed 500 characters';

  if (!form.businessAddress.trim()) errors.businessAddress = 'Business address is required';
  else if (form.businessAddress.length > 1000) errors.businessAddress = 'Address must not exceed 1000 characters';

  if (form.businessRegistrationInfo.length > 500) {
    errors.businessRegistrationInfo = 'Registration info must not exceed 500 characters';
  }

  if (!form.brandCategory) errors.brandCategory = 'Select a brand category';

  if (!form.password) errors.password = 'Password is required';
  else if (form.password.length < 8 || form.password.length > 100) {
    errors.password = 'Password must be between 8 and 100 characters';
  }

  if (!form.confirmPassword) errors.confirmPassword = 'Please confirm your password';
  else if (form.password !== form.confirmPassword) errors.confirmPassword = 'Passwords do not match';

  if (!form.securityQuestion) errors.securityQuestion = 'Choose a security question';
  if (!form.securityAnswer.trim()) errors.securityAnswer = 'Your answer is required';
  else if (form.securityAnswer.trim().length > 200) errors.securityAnswer = 'Answer must not exceed 200 characters';

  return errors;
}

function BrandRegisterPage() {
  const { user, isAuthenticated, isInitializing, refreshUser, logout } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState(INITIAL_FORM);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (isInitializing) {
    return <SessionLoading />;
  }

  if (isAuthenticated) {
    return <Navigate to={user?.role === 'BRAND' ? '/brand' : '/'} replace />;
  }

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
    setErrors((current) => ({ ...current, [name]: undefined }));
    setFormError('');
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    const nextErrors = validate(form);
    setErrors(nextErrors);
    setFormError('');

    if (Object.keys(nextErrors).length > 0) {
      return;
    }

    setSubmitting(true);
    try {
      const auth = await registerBrand({
        brandName: form.brandName.trim(),
        ownerName: form.ownerName.trim(),
        username: form.username.trim(),
        businessEmail: form.businessEmail.trim(),
        contactNumber: form.contactNumber.trim() || null,
        description: form.description.trim() || null,
        logoUrl: form.logoUrl.trim() || null,
        websiteUrl: form.websiteUrl.trim() || null,
        businessAddress: form.businessAddress.trim(),
        businessRegistrationInfo: form.businessRegistrationInfo.trim() || null,
        brandCategory: form.brandCategory,
        password: form.password,
        confirmPassword: form.confirmPassword,
        securityQuestion: form.securityQuestion,
        securityAnswer: form.securityAnswer.trim(),
      });
      storeToken(auth.token);
      try {
        await refreshUser();
      } catch {
        logout();
      }
      navigate('/brand', { replace: true });
    } catch (error) {
      const fieldErrors = getApiFieldErrors(error, FIELD_NAMES);
      if (Object.keys(fieldErrors).length > 0) {
        setErrors(fieldErrors);
      } else {
        setFormError(getApiErrorMessage(error));
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="cm-brand-reg">
      <div className="cm-container cm-brand-reg__grid">
        <aside className="cm-brand-reg__aside">
          <span className="cm-brand-reg__badge">Sell on ProductVerse</span>
          <h2 className="cm-brand-reg__aside-title">Bring your brand to a marketplace built for custom design.</h2>
          <p className="cm-brand-reg__aside-text">
            Apply once. Once approved, you get a dedicated brand dashboard to manage products,
            inventory, orders, reviews and analytics.
          </p>
          <ol className="cm-brand-reg__steps">
            <li><strong>Apply</strong> — submit your business details.</li>
            <li><strong>Review</strong> — a platform admin reviews the application.</li>
            <li><strong>Sell</strong> — publish approved products to the marketplace.</li>
          </ol>
          <p className="cm-brand-reg__aside-note">
            Already have an account? <Link to="/login">Sign in</Link> instead.
          </p>
        </aside>

        <div className="cm-brand-reg__card">
          <span className="cm-eyebrow">Brand application</span>
          <h1 className="cm-brand-reg__title">Register your brand</h1>
          <p className="cm-brand-reg__subtitle">
            Fields marked with * are required. Your application is reviewed before your products go live.
          </p>

          {formError && <div className="cm-brand-reg__alert" role="alert">{formError}</div>}

          <form className="cm-brand-reg__form" onSubmit={handleSubmit} noValidate>
            <div className="cm-brand-reg__row">
              <div className="cm-brand-reg__field">
                <label htmlFor="brandName">Brand name *</label>
                <input id="brandName" name="brandName" value={form.brandName} onChange={handleChange} maxLength={150} autoComplete="organization" />
                {errors.brandName && <span className="cm-brand-reg__error">{errors.brandName}</span>}
              </div>
              <div className="cm-brand-reg__field">
                <label htmlFor="ownerName">Owner name *</label>
                <input id="ownerName" name="ownerName" value={form.ownerName} onChange={handleChange} maxLength={150} autoComplete="name" />
                {errors.ownerName && <span className="cm-brand-reg__error">{errors.ownerName}</span>}
              </div>
            </div>

            <div className="cm-brand-reg__row">
              <div className="cm-brand-reg__field">
                <label htmlFor="username">Sign-in username *</label>
                <input id="username" name="username" value={form.username} onChange={handleChange} maxLength={30} autoComplete="username" placeholder="Used to sign in, e.g. acmestudio" />
                {errors.username && <span className="cm-brand-reg__error">{errors.username}</span>}
              </div>
              <div className="cm-brand-reg__field">
                <label htmlFor="businessEmail">Business email *</label>
                <input id="businessEmail" name="businessEmail" type="email" value={form.businessEmail} onChange={handleChange} maxLength={255} autoComplete="email" />
                {errors.businessEmail && <span className="cm-brand-reg__error">{errors.businessEmail}</span>}
              </div>
            </div>

            <div className="cm-brand-reg__row">
              <div className="cm-brand-reg__field">
                <label htmlFor="contactNumber">Contact number</label>
                <input id="contactNumber" name="contactNumber" value={form.contactNumber} onChange={handleChange} maxLength={30} autoComplete="tel" />
                {errors.contactNumber && <span className="cm-brand-reg__error">{errors.contactNumber}</span>}
              </div>
              <div className="cm-brand-reg__field">
                <label htmlFor="websiteUrl">Website</label>
                <input id="websiteUrl" name="websiteUrl" value={form.websiteUrl} onChange={handleChange} maxLength={500} placeholder="https://" />
                {errors.websiteUrl && <span className="cm-brand-reg__error">{errors.websiteUrl}</span>}
              </div>
            </div>

            <div className="cm-brand-reg__field">
              <label htmlFor="brandCategory">Brand category *</label>
              <select id="brandCategory" name="brandCategory" value={form.brandCategory} onChange={handleChange}>
                <option value="">Select a category</option>
                {BRAND_CATEGORIES.map((category) => (
                  <option key={category} value={category}>{category}</option>
                ))}
              </select>
              {errors.brandCategory && <span className="cm-brand-reg__error">{errors.brandCategory}</span>}
            </div>

            <div className="cm-brand-reg__field">
              <label htmlFor="businessAddress">Business address *</label>
              <textarea id="businessAddress" name="businessAddress" value={form.businessAddress} onChange={handleChange} maxLength={1000} rows={2} />
              {errors.businessAddress && <span className="cm-brand-reg__error">{errors.businessAddress}</span>}
            </div>

            <div className="cm-brand-reg__row">
              <div className="cm-brand-reg__field">
                <label htmlFor="businessRegistrationInfo">Business registration info</label>
                <input
                  id="businessRegistrationInfo"
                  name="businessRegistrationInfo"
                  value={form.businessRegistrationInfo}
                  onChange={handleChange}
                  maxLength={500}
                  placeholder="GSTIN / registration number"
                />
                {errors.businessRegistrationInfo && <span className="cm-brand-reg__error">{errors.businessRegistrationInfo}</span>}
              </div>
              <div className="cm-brand-reg__field">
                <label htmlFor="logoUrl">Logo URL</label>
                <input id="logoUrl" name="logoUrl" value={form.logoUrl} onChange={handleChange} maxLength={500} placeholder="https://" />
                {errors.logoUrl && <span className="cm-brand-reg__error">{errors.logoUrl}</span>}
              </div>
            </div>

            <div className="cm-brand-reg__field">
              <label htmlFor="description">Brand description</label>
              <textarea id="description" name="description" value={form.description} onChange={handleChange} maxLength={5000} rows={4} />
              {errors.description && <span className="cm-brand-reg__error">{errors.description}</span>}
            </div>

            <div className="cm-brand-reg__row">
              <div className="cm-brand-reg__field">
                <label htmlFor="password">Password *</label>
                <input id="password" name="password" type="password" value={form.password} onChange={handleChange} maxLength={100} autoComplete="new-password" />
                {errors.password && <span className="cm-brand-reg__error">{errors.password}</span>}
              </div>
              <div className="cm-brand-reg__field">
                <label htmlFor="confirmPassword">Confirm password *</label>
                <input id="confirmPassword" name="confirmPassword" type="password" value={form.confirmPassword} onChange={handleChange} maxLength={100} autoComplete="new-password" />
                {errors.confirmPassword && <span className="cm-brand-reg__error">{errors.confirmPassword}</span>}
              </div>
            </div>

            <div className="cm-brand-reg__row">
              <div className="cm-brand-reg__field">
                <label htmlFor="securityQuestion">Security question *</label>
                <select id="securityQuestion" name="securityQuestion" value={form.securityQuestion} onChange={handleChange}>
                  <option value="">Select a question</option>
                  {SECURITY_QUESTIONS.map((question) => (
                    <option key={question} value={question}>{question}</option>
                  ))}
                </select>
                {errors.securityQuestion && <span className="cm-brand-reg__error">{errors.securityQuestion}</span>}
              </div>
              <div className="cm-brand-reg__field">
                <label htmlFor="securityAnswer">Your answer *</label>
                <input id="securityAnswer" name="securityAnswer" value={form.securityAnswer} onChange={handleChange} maxLength={200} autoComplete="off" placeholder="Used to reset your password" />
                {errors.securityAnswer && <span className="cm-brand-reg__error">{errors.securityAnswer}</span>}
              </div>
            </div>

            <div className="cm-brand-reg__actions">
              <Button type="submit" variant="primary" size="lg" disabled={submitting}>
                {submitting ? 'Submitting application…' : 'Submit brand application'}
              </Button>
              <p className="cm-brand-reg__fineprint">
                By submitting you agree to marketplace review. Applications start in <strong>PENDING</strong> status.
              </p>
            </div>
          </form>
        </div>
      </div>
    </section>
  );
}

export default BrandRegisterPage;
