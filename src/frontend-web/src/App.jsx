import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Home from './pages/Home';
import Register from './pages/Register';
import Login from './pages/Login';
import PrivateRoute from './pages/PrivateRoute';
import OrganizerPage from './pages/OrganizerPage';

function App() {
  return (
    <BrowserRouter>
      <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />

          <Route 
            path="/organizer/:id" 
            element={
              <PrivateRoute>
                <OrganizerPage />
              </PrivateRoute>
            }
          />
      </Routes>
    </BrowserRouter>
  );
}

export default App;