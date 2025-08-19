import axios from "axios";

const API_URL = "http://localhost:5000/api/book";

const getBooks = () => axios.get(API_URL).then((res) => res.data);

const getBookById = (id) =>
  axios.get(`${API_URL}/${id}`).then((res) => res.data);

const addBook = (book) => axios.post(API_URL, book);

const updateBook = (id, book) => axios.put(`${API_URL}/${id}`, book);

const deleteBook = (id) => axios.delete(`${API_URL}/${id}`);

export default {
  getBooks,
  getBookById,
  addBook,
  updateBook,
  deleteBook,
};
