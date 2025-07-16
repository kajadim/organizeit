import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import './Register.css';
import api from '../api'; 
import Loader from './Loader.jsx'

export default function Register() {

  const navigate = useNavigate();

  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem("token");
    const userId = localStorage.getItem("userId");
    const role = localStorage.getItem("role");

    if (token && userId && role) {
      if (role === "organizer") navigate(`/organizer/${userId}`);
      if (role === "supplier") navigate(`/supplier/${userId}`);
    }
  }, [navigate]);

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
  const [successMsg, setSuccessMsg] = useState('');

  const nameRegex = /^.{3,}$/;
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/;

  function validate() {
    const newErrors = {};

    if (!nameRegex.test(form.name)) newErrors.name = "Name must be at least 3 characters.";
    if (!nameRegex.test(form.surname)) newErrors.surname = "Surname must be at least 3 characters.";
    if (!emailRegex.test(form.email)) newErrors.email = "Enter a valid email address.";
    if (!passwordRegex.test(form.password)) newErrors.password = "Password must be at least 8 characters, contain upper, lower case letters, numbers and special characters.";
    if (form.password !== form.confirmPassword) newErrors.confirmPassword = "Passwords do not match.";

    return newErrors;
  }

  const handleChange = e => {
    setForm({ ...form, [e.target.name]: e.target.value });
    setErrors({});
    setApiError('');
    setSuccessMsg('');
  }

  const handleSubmit = async e => {
    e.preventDefault();

    const newErrors = validate();
    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    setLoading(true);

    try {
      const payload = {
        name: form.name,
        surname: form.surname,
        email: form.email,
        password: form.password,
        role: form.role.toLowerCase()
      };

      const response = await api.post('/auth/register', payload);

      localStorage.setItem('token', response.data.token);
      localStorage.setItem('role', response.data.role);
      localStorage.setItem('userId', response.data.userId);

      setSuccessMsg('Registration successful! Redirecting...');
      setTimeout(() => {
        if (response.data.role === "organizer") navigate(`/organizer/${response.data.userId}`);
        else if (response.data.role === "supplier") navigate(`/supplier/${response.data.userId}`);
      }, 1200);
    }
    catch (err) {
      setApiError(err.response?.data || "Registration error");
    }
    finally
    {
      setLoading(false);
    }
  };

  const roles = [
    { label: "Organizer", value: "organizer" },
    { label: "Supplier", value: "supplier" }
  ];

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
                <label>Name</label>
                <input
                  name="name"
                  placeholder="Input name"
                  value={form.name}
                  onChange={handleChange}
                  className={errors.name ? 'error' : ''}
                  required
                />
                {errors.name && <span className="error-message">{errors.name}</span>}
              </div>
              <div className="input-group">
                <label>Surname</label>
                <input
                  name="surname"
                  placeholder="Input surname"
                  value={form.surname}
                  onChange={handleChange}
                  className={errors.surname ? 'error' : ''}
                  required
                />
                {errors.surname && <span className="error-message">{errors.surname}</span>}
              </div>
            </div>

            <div className="input-group">
              <label>E-mail</label>
              <input
                type="email"
                name="email"
                placeholder="example@email.com"
                value={form.email}
                onChange={handleChange}
                className={errors.email ? 'error' : ''}
                required
              />
              {errors.email && <span className="error-message">{errors.email}</span>}
            </div>

            <div className="input-group">
              <label>Password</label>
              <input
                type="password"
                name="password"
                placeholder="Input password"
                value={form.password}
                onChange={handleChange}
                className={errors.password ? 'error' : ''}
                required
                autoComplete="new-password"
              />
              {errors.password && <span className="error-message">{errors.password}</span>}
            </div>

            <div className="input-group">
              <label>Confirm password</label>
              <input
                type="password"
                name="confirmPassword"
                placeholder="Confirm password"
                value={form.confirmPassword}
                onChange={handleChange}
                className={errors.confirmPassword ? 'error' : ''}
                required
                autoComplete="new-password"
              />
              {errors.confirmPassword && <span className="error-message">{errors.confirmPassword}</span>}
            </div>

            <div className="input-group">
              <label>Role</label>
              <div className="role-radio-group">
                {roles.map(r => (
                  <label key={r.value} className={form.role === r.value ? 'selected' : ''}>
                    <input
                      type="radio"
                      name="role"
                      value={r.value}
                      checked={form.role === r.value}
                      onChange={handleChange}
                    />
                    {r.label}
                  </label>
                ))}
              </div>
            </div>

            <button type="submit" className="register-button">Register</button>
          </form>

        )}

        {apiError && <div className="api-error">{apiError}</div>}
        {successMsg && <div className="success-msg">{successMsg}</div>}

        <p className="login-link">
          Already have an account?{' '}
          <span onClick={() => navigate('/login')}>Log in</span>
        </p>

      </div>

    </div>
  );
}