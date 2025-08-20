import { Link, Route, Routes } from "react-router-dom";
import "./App.css";
import CrudList from "./Components/CrudList";
import CrudForm from "./Components/CrudForm";

function App() {
  return (
    <div id="root">
      <nav id="main-nav">
        <Link to="/">Povratak na listu knjiga</Link>
        <Link to="/add">Dodaj knjigu</Link>
      </nav>
      <Routes>
        <Route path="/" element={<CrudList />} />
        <Route path="/add" element={<CrudForm />} />
        <Route path="/edit/:id" element={<CrudForm />}></Route>
      </Routes>
    </div>
  );
}

export default App;
