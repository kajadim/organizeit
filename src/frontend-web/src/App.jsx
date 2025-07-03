import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Home from './pages/Home';
import Register from './pages/Register';
import Login from './pages/Login';
import PrivateRoute from './pages/PrivateRoute';
import OrganizerPage from './pages/OrganizerPage';
import SupplierPage from './pages/SupplierPage';

import CreateEvent from './pages/CreateEvent';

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
          <Route 
            path="/supplier/:id" 
            element={
              <PrivateRoute>
                <SupplierPage />
              </PrivateRoute>
                  }
                />
          <Route 
            path="/organizer/:id/create-event" 
            element={
              <PrivateRoute>
                <CreateEvent />
              </PrivateRoute>
            }
          />

      </Routes>
    </BrowserRouter>
  );
}

export default App;