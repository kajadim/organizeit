import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import './Register.css';
import api from '../api'; 
import Loader from './Loader.jsx'

const ROLE_OPTIONS = [
  { label: 'Organizer', value: 'organizer' },
  { label: 'Supplier', value: 'supplier' },
];

export default function Register() {

  const navigate = useNavigate();

  const [loading, setLoading] = useState(false);

  const [form, setForm] = useState({
    name: '',
    surname: '',
    email: '',
    password: '',
    confirmPassword: '',
    role: 'organizer',
  });

  const [errors, setErrors] = useState({});
  const [apiError, setApiError] = useState('');

  // useEffect(() => {
  //   const token = localStorage.getItem("token");
  //   const userId = localStorage.getItem("userId");
  //   const role = localStorage.getItem("role");

  //   if (token && userId && role) {
  //     if (role === "organizer") {
  //       navigate(`/organizer/${userId}`, { replace: true });
  //     } else if (role === "supplier") {
  //       navigate(`/supplier/${userId}`, { replace: true });
  //     }
  //   }
  // }, [navigate]);

  useEffect(() => {
    const token = localStorage.getItem('token');
    const userId = localStorage.getItem('userId');
    const rawRole = localStorage.getItem('role');

    if (!token || !userId) return;

    const role = (rawRole || 'organizer').toLowerCase();
    if (role === 'supplier') {
      navigate(`/supplier/${userId}`, { replace: true });
    } else {
      navigate(`/organizer/${userId}`, { replace: true });
    }
  }, [navigate]);

  const nameRegex = /^.{3,}$/;
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/;

  function validate(values) {
    const newErrors = {};

    if (!nameRegex.test(values.name)) newErrors.name = "Name must be at least 3 characters.";
    if (!nameRegex.test(values.surname)) newErrors.surname = "Surname must be at least 3 characters.";
    if (!emailRegex.test(values.email)) newErrors.email = "Enter a valid email address.";
    if (!passwordRegex.test(values.password)) newErrors.password = "Password must be at least 8 characters, contain upper, lower case letters, numbers and special characters.";
    if (values.password !== values.confirmPassword) newErrors.confirmPassword = "Passwords do not match.";

    return newErrors;
  }

  const handleChange = e => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setApiError('');
    setErrors((prev) => {
      if (!prev[name]) return prev;
      const copy = { ...prev };
      delete copy[name];
      return copy;
    });
  }

  const handleSubmit = async e => {
    e.preventDefault();

    if (loading) return;

    const values = {
      ...form,
      name: form.name.trim(),
      surname: form.surname.trim(),
      email: form.email.trim().toLowerCase(),
    };

    const newErrors = validate(values);
    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    setLoading(true);

    try {
      const payload = {
        name: values.name,
        surname: values.surname,
        email: values.email,
        password: values.password,
        role: values.role.toLowerCase()
      };

      const response = await api.post('/auth/register', payload);

      const token = response?.data?.token;
      const role = (response?.data?.role || 'organizer').toLowerCase();
      const userId = response?.data?.userId;

      if (!token || !userId) {
        throw new Error('Invalid response from server.');
      }
      
      localStorage.setItem('token', token);
      localStorage.setItem('role', role);
      localStorage.setItem('userId', userId);

      navigate(role === 'supplier' ? `/supplier/${userId}` : `/organizer/${userId}`, {
        replace: true,
      });
    }
    catch (err) {
      console.error("Registration error details:", err);
      const msg =
        err?.response?.data?.message ||
        err?.response?.data ||
        err?.message ||
        'Registration error';
      setApiError(String(msg));
    }
    finally
    {
      setLoading(false);
    }
  };

  return (
    <div className="register-container">

      <button className="home-button" onClick={() => navigate('/')}>
        <i className="fas fa-home"></i> Home
      </button>

      <div className="form-card">

        <h2>Register</h2>
        <p className="subtitle">Create an account to start organizing events</p>

        {loading ? (
          <Loader text="Registering..." />
        ) : (

          <form onSubmit={handleSubmit} noValidate>

            <div className="input-row">
              <div className="input-group">
                <label htmlFor="name">Name</label>
                <input
                  id="name"
                  type="text"
                  name="name"
                  placeholder="Input name"
                  value={form.name}
                  onChange={handleChange}
                  className={errors.name ? 'error' : ''}
                  required
                  disabled={loading}
                  aria-invalid={!!errors.name}
                  aria-describedby={errors.name ? 'err-name' : undefined}
                />
                {errors.name && (
                  <span id="err-name" className="error-message" aria-live="polite">
                    {errors.name}
                  </span>
                )}
              </div>
              <div className="input-group">
                <label htmlFor="surname">Surname</label>
                <input
                  id="surname"
                  type="text"
                  name="surname"
                  placeholder="Input surname"
                  value={form.surname}
                  onChange={handleChange}
                  className={errors.surname ? 'error' : ''}
                  required
                  disabled={loading}
                  aria-invalid={!!errors.surname}
                  aria-describedby={errors.surname ? 'err-surname' : undefined}
                />
                {errors.surname && (
                  <span id="err-surname" className="error-message" aria-live="polite">
                    {errors.surname}
                  </span>
                )}
              </div>
            </div>

            <div className="input-group">
              <label htmlFor="email">E-mail</label>
              <input
                id="email"
                type="email"
                name="email"
                placeholder="example@email.com"
                value={form.email}
                onChange={handleChange}
                className={errors.email ? 'error' : ''}
                required
                disabled={loading}
                aria-invalid={!!errors.email}
                aria-describedby={errors.email ? 'err-email' : undefined}
              />
              {errors.email && (
                <span id="err-email" className="error-message" aria-live="polite">
                  {errors.email}
                </span>
              )}
            </div>

            <div className="input-group">
              <label htmlFor="password">Password</label>
              <input
                id="password"
                type="password"
                name="password"
                placeholder="Input password"
                value={form.password}
                onChange={handleChange}
                className={errors.password ? 'error' : ''}
                required
                autoComplete="new-password"
                disabled={loading}
                aria-invalid={!!errors.password}
                aria-describedby={errors.password ? 'err-password' : undefined}
              />
              {errors.password && (
                <span id="err-password" className="error-message" aria-live="polite">
                  {errors.password}
                </span>
              )}
            </div>

            <div className="input-group">
              <label htmlFor="confirmPassword">Confirm password</label>
              <input
                id="confirmPassword"
                type="password"
                name="confirmPassword"
                placeholder="Confirm password"
                value={form.confirmPassword}
                onChange={handleChange}
                className={errors.confirmPassword ? 'error' : ''}
                required
                autoComplete="new-password"
                disabled={loading}
                aria-invalid={!!errors.confirmPassword}
                aria-describedby={errors.confirmPassword ? 'err-confirm' : undefined}
              />
              {errors.confirmPassword && (
                <span id="err-confirm" className="error-message" aria-live="polite">
                  {errors.confirmPassword}
                </span>
              )}
            </div>

            <div className="input-group">
              <label>Role</label>
              <div className="role-radio-group">
                {ROLE_OPTIONS.map(r => (
                  <label key={r.value} className={form.role === r.value ? 'selected' : ''}>
                    <input
                      type="radio"
                      name="role"
                      value={r.value}
                      checked={form.role === r.value}
                      onChange={handleChange}
                      disabled={loading}
                    />
                    {r.label}
                  </label>
                ))}
              </div>
            </div>

            <button type="submit" className="register-button" disabled={loading}>Register</button>
          </form>

        )}

        {apiError && <div className="api-error">{apiError}</div>}

        <p className="login-link">
          Already have an account?{' '}
          <span onClick={() => navigate('/login')}>Log in</span>
        </p>

      </div>

    </div>
  );
}