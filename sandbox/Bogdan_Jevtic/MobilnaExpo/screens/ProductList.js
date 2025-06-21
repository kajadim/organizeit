import React, { useEffect, useState } from 'react';
import { View, Text, FlatList, ActivityIndicator, StyleSheet, Button, TextInput, ScrollView, Alert } from 'react-native';
import { getProducts, updateProduct, addProduct, deleteProduct } from '../api/productApi.js'; // Dodato deleteProduct

const ProductList = () => {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  // Za update
  const [editId, setEditId] = useState(null);
  const [newName, setNewName] = useState('');
  const [newDescription, setNewDescription] = useState('');
  const [newPrice, setNewPrice] = useState('');

  // Za dodavanje
  const [adding, setAdding] = useState(false);
  const [addName, setAddName] = useState('');
  const [addDescription, setAddDescription] = useState('');
  const [addPrice, setAddPrice] = useState('');

  useEffect(() => {
    const fetchData = async () => {
      const data = await getProducts();
      console.log('Svi product Id-jevi:', data.map(p => p.id));
      setProducts(data);
      setLoading(false);
    };
    fetchData();
  }, []);

  const refreshProducts = async () => {
    setLoading(true);
    const data = await getProducts();
    setProducts(data);
    setLoading(false);
  };

  const startEdit = (product) => {
    setEditId(product.id);
    setNewName(product.name);
    setNewDescription(product.description);
    setNewPrice(product.price ? product.price.toString() : '');
  };

  const submitUpdate = async () => {
    if (!newName.trim()) {
      alert('Ime proizvoda ne može biti prazno');
      return;
    }
    const priceValue = parseFloat(newPrice);
    if (isNaN(priceValue)) {
      alert('Cena mora biti broj');
      return;
    }
    try {
      await updateProduct(editId, {
        name: newName,
        description: newDescription,
        price: priceValue,
      });
      setEditId(null);
      setNewName('');
      setNewDescription('');
      setNewPrice('');
      await refreshProducts();
    } catch (error) {
      alert('Greška pri apdejtovanju proizvoda');
    }
  };

  const submitAdd = async () => {
    if (!addName.trim()) {
      alert('Ime proizvoda ne može biti prazno');
      return;
    }
    const priceValue = parseFloat(addPrice);
    if (isNaN(priceValue)) {
      alert('Cena mora biti broj');
      return;
    }

    try {
      await addProduct({
        name: addName,
        description: addDescription,
        price: priceValue,
      });
      setAddName('');
      setAddDescription('');
      setAddPrice('');
      setAdding(false);
      await refreshProducts();
    } catch (error) {
      alert('Greška pri dodavanju proizvoda');
    }
  };

 const handleDelete = async (id) => {
  console.log('ID za brisanje:', id); // Ovde proveravaš da li se ID hvata
  try {
    await deleteProduct(id);
    await refreshProducts();
  } catch (error) {
    alert('Greška pri brisanju proizvoda');
  }
};
  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#007AFF" />
      </View>
    );
  }

  if (products.length === 0 && !adding) {
    return (
      <View style={styles.center}>
        <Text>Nema dostupnih proizvoda.</Text>
        <Button title="Dodaj novi proizvod" onPress={() => setAdding(true)} />
      </View>
    );
  }

  return (
    <View style={{ flex: 1 }}>
      {adding ? (
        <ScrollView style={styles.addContainer}>
          <TextInput
            style={styles.input}
            placeholder="Ime proizvoda"
            value={addName}
            onChangeText={setAddName}
          />
          <TextInput
            style={styles.input}
            placeholder="Opis proizvoda"
            multiline
            value={addDescription}
            onChangeText={setAddDescription}
          />
          <TextInput
            style={styles.input}
            placeholder="Cena"
            keyboardType="numeric"
            value={addPrice}
            onChangeText={setAddPrice}
          />
          <Button title="Dodaj proizvod" onPress={submitAdd} />
          <Button title="Otkaži" color="red" onPress={() => setAdding(false)} />
        </ScrollView>
      ) : (
        <View style={{ margin: 10 }}>
          <Button title="Dodaj novi proizvod" onPress={() => setAdding(true)} />
        </View>
      )}

      <FlatList
        data={products}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <View style={styles.item}>
            {editId === item.id ? (
              <ScrollView>
                <TextInput
                  style={styles.input}
                  value={newName}
                  onChangeText={setNewName}
                  placeholder="Ime proizvoda"
                />
                <TextInput
                  style={styles.input}
                  value={newDescription}
                  onChangeText={setNewDescription}
                  placeholder="Opis proizvoda"
                  multiline
                />
                <TextInput
                  style={styles.input}
                  value={newPrice}
                  onChangeText={setNewPrice}
                  placeholder="Cena"
                  keyboardType="numeric"
                />
                <Button title="Sačuvaj" onPress={submitUpdate} />
                <Button title="Otkaži" color="red" onPress={() => setEditId(null)} />
              </ScrollView>
            ) : (
              <>
                <Text style={styles.title}>{item.name}</Text>
                <Text style={styles.description}>{item.description}</Text>
                <Text style={styles.price}>Cena: {item.price} RSD</Text>
                <Button title="Izmeni" onPress={() => startEdit(item)} />
                <Button title="Izbriši" color="red" onPress={() => handleDelete(item.id)} />
              </>
            )}
          </View>
        )}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  addContainer: {
    margin: 16,
    borderWidth: 1,
    borderColor: '#ccc',
    padding: 10,
    borderRadius: 6,
  },
  item: { padding: 16, borderBottomWidth: 1, borderBottomColor: '#ccc' },
  title: { fontSize: 18, fontWeight: 'bold' },
  description: { color: '#666', marginBottom: 8 },
  price: { color: '#555', marginBottom: 8 },
  input: {
    borderWidth: 1,
    borderColor: '#ccc',
    padding: 8,
    marginBottom: 12,
    borderRadius: 4,
  },
});

export default ProductList;
