import axios from "axios";

const API_URL = "http://192.168.1.8:5000/api/book";

export async function getBooks() {
  const res = await axios.get(API_URL);
  return res.data;
}

export async function addBook(book) {
  const res = await axios.post(API_URL, book);
  return res.data;
}

export async function updateBook(id, book) {
  const res = await axios.put(`${API_URL}/${id}`, book);
  return res.data;
}

export async function deleteBook(id) {
  const res = await axios.delete(`${API_URL}/${id}`);
  return res.data;
}
