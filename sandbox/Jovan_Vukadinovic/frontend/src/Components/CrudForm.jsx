import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import CrudService from "../Services/CrudService";

const CrudForm = () => {
  const navigate = useNavigate();
  const { id } = useParams();

  const [book, setBook] = useState({
    naziv: "",
    autor: "",
    isbn: "",
    godina: "",
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    setError("");
    CrudService.getBookById(id)
      .then((b) =>
        setBook({
          naziv: b?.naziv ?? "",
          autor: b?.autor ?? "",
          isbn: b?.isbn ?? "",
          godina: (b?.godina ?? "").toString(),
        })
      )
      .catch((err) => {
        console.error("Greška pri učitavanju knjige:", err);
        setError("Nije moguće učitati knjigu.");
      })
      .finally(() => setLoading(false));
  }, [id]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setBook((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const godinaBroj = parseInt(book.godina, 10);
    if (!book.naziv || !book.autor || !book.isbn || isNaN(godinaBroj)) {
      alert("Popuni sva polja ispravno.");
      return;
    }

    const payload = {
      naziv: book.naziv.trim(),
      autor: book.autor.trim(),
      isbn: book.isbn.trim(),
      godina: godinaBroj,
    };

    try {
      if (id) {
        await CrudService.updateBook(id, payload);
      } else {
        await CrudService.addBook(payload);
      }
      navigate("/");
    } catch (err) {
      console.error("Greška pri snimanju:", err);
    }
  };

  return (
    <div className="container">
      <h2>{id ? "Izmeni knjigu" : "Dodaj knjigu"}</h2>

      <form onSubmit={handleSubmit} className="form-grid">
        <div>
          <label>Naziv</label>
          <input
            name="naziv"
            value={book.naziv}
            onChange={handleChange}
            placeholder="Naziv knjige"
            required
          />
        </div>
        <div>
          <label>Autor</label>
          <input
            name="autor"
            value={book.autor}
            onChange={handleChange}
            placeholder="Autor"
            required
          />
        </div>
        <div>
          <label>ISBN</label>
          <input
            name="isbn"
            value={book.isbn}
            onChange={handleChange}
            placeholder="ISBN"
            required
          />
        </div>
        <div>
          <label>Godina</label>
          <input
            name="godina"
            type="number"
            inputMode="numeric"
            min={1000}
            max={9999}
            value={book.godina}
            onChange={handleChange}
            placeholder="npr. 2020"
            required
          />
        </div>

        {error && <p style={{ color: "crimson", marginTop: 6 }}>{error}</p>}

        <div className="actions" style={{ marginTop: 12 }}>
          <button className="button" type="submit" disabled={loading}>
            {loading ? "Snimam..." : id ? "Sačuvaj izmene" : "Dodaj"}
          </button>
          <button
            type="button"
            className="button ghost"
            onClick={() => navigate("/")}
            disabled={loading}
          >
            Otkaži
          </button>
        </div>
      </form>
    </div>
  );
};

export default CrudForm;
