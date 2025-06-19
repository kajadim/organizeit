import React, { useEffect, useState } from 'react';
import axios from 'axios';

function App() {
  const [items, setItems] = useState([]);
  const [newItem, setNewItem] = useState({ name: '', description: '' });
  const [editingId, setEditingId] = useState(null);

  const apiUrl = 'http://localhost:5221/api/items';

  useEffect(() => {
    fetchItems();
  }, []);

  const fetchItems = async () => {
    try {
      const res = await axios.get(apiUrl);
      setItems(res.data);
    } catch (err) {
      console.error('Greška prilikom učitavanja:', err);
    }
  };

  const handleChange = (e) => {
    setNewItem({ ...newItem, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      if (editingId) {
        await axios.put(`${apiUrl}/${editingId}`, newItem);
        setEditingId(null);
      } else {
        await axios.post(apiUrl, newItem);
      }

      setNewItem({ name: '', description: '' });
      fetchItems();
    } catch (err) {
      console.error('Greška prilikom slanja:', err);
    }
  };

  const handleDelete = async (id) => {
    try {
      await axios.delete(`${apiUrl}/${id}`);
      setItems(items.filter(item => item.id !== id));
    } catch (err) {
      console.error('Greška prilikom brisanja:', err);
    }
  };

  const handleEdit = (item) => {
    setEditingId(item.id);
    setNewItem({ name: item.name, description: item.description });
  };

  return (
    <div style={{ padding: '20px' }}>
      <h1>OrganizeIt</h1>

      <form onSubmit={handleSubmit}>
        <input
          name="name"
          placeholder="Naziv"
          value={newItem.name}
          onChange={handleChange}
          required
        />
        <input
          name="description"
          placeholder="Opis"
          value={newItem.description}
          onChange={handleChange}
          required
        />
        <button type="submit">{editingId ? 'Sačuvaj izmene' : 'Dodaj'}</button>
        {editingId && (
          <button type="button" onClick={() => {
            setEditingId(null);
            setNewItem({ name: '', description: '' });
          }}>Otkaži</button>
        )}
      </form>

      <ul>
        {items.map(item => (
          <li key={item.id}>
            <strong>{item.name}</strong> - {item.description}
            <button onClick={() => handleEdit(item)} style={{ marginLeft: '10px' }}>Izmeni</button>
            <button onClick={() => handleDelete(item.id)} style={{ marginLeft: '5px' }}>Obriši</button>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default App;
