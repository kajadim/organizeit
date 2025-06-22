import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Home from './pages/Home';

function App() {
  return (
    <BrowserRouter>
      <Routes>
          <Route path="/" element={<Home />} />
          {/* <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} /> */}
          {/* ovde ce ubuduce da idu login i register deo, sada ih jos nema */}
        </Routes>
      </BrowserRouter>
  );
}

export default App;