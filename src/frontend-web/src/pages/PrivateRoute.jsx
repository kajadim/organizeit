// PrivateRoute.jsx
import { Navigate, Outlet, useLocation } from 'react-router-dom';

function parseJwt(token) {
  try {
    const base64 = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    return JSON.parse(atob(base64));
  } catch {
    return null;
  }
}

function isExpired(token) {
  const payload = parseJwt(token);
  const expSec = payload?.exp;
  if (!expSec) return true;                 
  return Date.now() >= expSec * 1000;       
}

export default function PrivateRoute({ children, allowedRole }) {
  const token = localStorage.getItem('token');
  const role = (localStorage.getItem('role') || '').toLowerCase();
  const location = useLocation();


  if (!token) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  
  if (isExpired(token)) {
    localStorage.removeItem('token');
    localStorage.removeItem('role');
    localStorage.removeItem('userId');
    return <Navigate to="/login" state={{ reason: 'expired' }} replace />;
  }

 
  if (allowedRole && role !== String(allowedRole).toLowerCase()) {
    return <Navigate to="/login" replace />;
  }

  return children ? children : <Outlet />;
}
