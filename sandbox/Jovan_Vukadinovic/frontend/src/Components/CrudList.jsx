import React, { useEffect, useState } from "react";
import CrudService from "../Services/CrudService";
import { Link } from "react-router-dom";
import "./CrudList.css";

const CrudList = () => {
  const [q, setQ] = useState("");
  const [books, setBooks] = useState([]);

  useEffect(() => {
    fetchBooks();
  }, []);

  const fetchBooks = () => {
    CrudService.getBooks()
      .then((data) => setBooks(data || []))
      .catch((err) => console.error("Greška prilikom dohvatanja knjiga:", err));
  };

  const handleDelete = (id) => {
    if (!window.confirm("Da li ste sigurni da želite da obrišete knjigu?"))
      return;
    CrudService.deleteBook(id)
      .then(() => fetchBooks())
      .catch((err) => console.error("Greška prilikom brisanja knjige:", err));
  };

  const filtered = books.filter((b) => {
    const term = q.trim().toLowerCase();
    if (!term) return true;
    const row = `${b.naziv ?? ""} ${b.autor ?? ""} ${b.isbn ?? ""} ${
      b.godina ?? ""
    }`.toLowerCase();
    return row.includes(term);
  });

  return (
    <>
      <div className="controls">
        <h2 id="book-title">Lista knjiga</h2>
        <input
          className="search"
          placeholder="Pretraga..."
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
      </div>

      {filtered.length === 0 ? (
        <p>Nema knjiga.</p>
      ) : (
        <table border="1" cellPadding="8" cellSpacing="0" id="book-table">
          <thead>
            <tr>
              <th>Naziv</th>
              <th>Autor</th>
              <th>ISBN</th>
              <th>Godina</th>
              <th>Akcije</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((book) => {
              const key = book.id || book._id;
              return (
                <tr key={key}>
                  <td>{book.naziv}</td>
                  <td>{book.autor}</td>
                  <td>{book.isbn}</td>
                  <td>{book.godina}</td>
                  <td>
                    <Link to={`/edit/${key}`}>Izmeni</Link>
                    {" | "}
                    <button onClick={() => handleDelete(key)}>Obriši</button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
    </>
  );
};

export default CrudList;
