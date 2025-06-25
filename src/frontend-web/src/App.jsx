import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Home from './pages/Home';
import Register from './pages/Register';
import Login from './pages/Login';
import PrivateRoute from './pages/PrivateRoute';

function App() {
  return (
    <BrowserRouter>
      <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />

        <Route element={<PrivateRoute />}>
          <Route path="/organizer/:id" />
          <Route path="/supplier/:id" />
        </Route>
        </Routes>
      </BrowserRouter>
  );
}

export default App;