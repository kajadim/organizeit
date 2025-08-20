import axios from "axios";

// Backend na tvojoj mašini:
const PORT = 5236;
const LAN = `http://192.168.1.24:5236/api`; 

const API = axios.create({
  baseURL: LAN, 
  timeout: 15000,
});

export default API;
