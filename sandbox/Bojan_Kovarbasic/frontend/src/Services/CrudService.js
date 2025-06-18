import axios from "axios"

const API_URL = "http://localhost:5000/api/student"

const getStudents = () => axios.get(API_URL).then(result => result.data)
const getStudentById = (id) => axios.get(`${API_URL}/${id}`).then(result => result.data);
const addStudent = (student) => axios.post(API_URL, student);
const updateStudent = (id, student) => axios.put(`${API_URL}/${id}`, student);
const deleteStudent = (id) => axios.delete(`${API_URL}/${id}`);

export default {
    getStudents,
    addStudent,
    deleteStudent,
    updateStudent,
    getStudentById
}