import axios from 'axios';
import { Platform } from 'react-native';

const API_URL = Platform.OS === 'web'
  ? 'http://localhost:5000/api/student'      
  : 'http://192.168.1.28:5000/api/student';

 // u zavisnosti da li koristimo expo go na telefonu ili web za mobilni deo unece se odgovarajuca adresa u API_URL

export const getStudents = () => axios.get(API_URL);

export const addStudent = (student) => axios.post(API_URL, student);

export const updateStudent = (id, student) => axios.put(`${API_URL}/${id}`, student);

export const deleteStudent = (id) => axios.delete(`${API_URL}/${id}`);