import axios from 'axios';
import { Platform } from "react-native"

const API_URL = "https://192.168.1.133:7236/api/Product"

export const getProducts = async () => {
  try {
    const response = await axios.get(API_URL);
    console.log('DATA from backend:', response.data);
    return response.data;
  } catch (error) {
    console.error('Greška prilikom dohvatanja proizvoda:', error);
    return [];
  }
};

export const updateProduct = async (id, updatedProduct) => {
  try {
    const response = await axios.put(`${API_URL}/${id}`, updatedProduct);
    return response.data;
  } catch (error) {
    console.error('Greška prilikom apdejta proizvoda:', error);
    throw error;
  }
};

export const addProduct = async (newProduct) => {
  try {
    const response = await axios.post(`${API_URL}`, newProduct);
    return response.data;
  } catch (error) {
    console.error('Greška prilikom dodavanja proizvoda:', error);
    throw error;
  }
};

export const deleteProduct = async (id) => {
  try {
    const response = await fetch(`${API_URL}/${id}`, {
      method: 'DELETE',
    });
    if (!response.ok) {
      throw new Error('Neuspešno brisanje proizvoda');
    }
  } catch (error) {
    console.error('Greška pri brisanju proizvoda:', error);
    throw error;
  }
};