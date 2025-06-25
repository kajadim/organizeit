import React, { useEffect, useState } from 'react';
import { View, Text, TextInput, Button, FlatList, StyleSheet, TouchableOpacity } from 'react-native';
import { getItems, addItem, deleteItem, updateItem } from './api/itemsApi';

export default function App() {
  const [items, setItems] = useState([]);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [editingId, setEditingId] = useState(null);

  const fetchItems = async () => {
    try {
      const data = await getItems();
      setItems(data);
    } catch (error) {
      console.log('❌ Greška pri dohvatanju:', error.message);
    }
  };

  const handleSubmit = async () => {
    if (!name || !description) return;

    try {
      if (editingId) {
        await updateItem(editingId, { id: editingId, name, description });
      } else {
        await addItem({ name, description });
      }
      setName('');
      setDescription('');
      setEditingId(null);
      fetchItems();
    } catch (error) {
      console.log('❌ Greška prilikom slanja:', error.message);
    }
  };

  const handleDelete = async (id) => {
    try {
      await deleteItem(id);
      fetchItems();
    } catch (error) {
      console.log('❌ Greška prilikom brisanja:', error.message);
    }
  };

  const handleEdit = (item) => {
    setEditingId(item.id);
    setName(item.name);
    setDescription(item.description);
  };

  useEffect(() => {
    fetchItems();
  }, []);

  return (
    <View style={styles.container}>
      <Text style={styles.title}>{editingId ? 'Izmeni stavku' : 'Dodaj stavku'}</Text>
      <TextInput
        style={styles.input}
        placeholder="Naziv"
        value={name}
        onChangeText={setName}
      />
      <TextInput
        style={styles.input}
        placeholder="Opis"
        value={description}
        onChangeText={setDescription}
      />
      <Button title={editingId ? "Sačuvaj" : "Dodaj"} onPress={handleSubmit} />

      <FlatList
        data={items}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <View style={styles.item}>
            <Text style={styles.itemText}>{item.name}: {item.description}</Text>
            <View style={styles.actions}>
              <TouchableOpacity onPress={() => handleEdit(item)}>
                <Text style={styles.edit}>Izmeni</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => handleDelete(item.id)}>
                <Text style={styles.delete}>Obriši</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { padding: 20, marginTop: 50 },
  title: { fontSize: 24, marginBottom: 10 },
  input: { borderWidth: 1, padding: 8, marginBottom: 10, borderRadius: 5 },
  item: { borderBottomWidth: 1, paddingVertical: 10 },
  itemText: { fontSize: 16 },
  actions: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 5 },
  edit: { color: 'blue', marginRight: 10 },
  delete: { color: 'red' }
});
