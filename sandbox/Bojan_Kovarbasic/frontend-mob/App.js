import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, Button, FlatList, TouchableOpacity, StyleSheet, ActivityIndicator, Alert } from 'react-native';
import { getStudents, addStudent, updateStudent, deleteStudent } from './api.js';

export default function App() {
  const [students, setStudents] = useState([]);
  const [ime, setIme] = useState('');
  const [prezime, setPrezime] = useState('');
  const [brojIndeksa, setBrojIndeksa] = useState('');
  const [godinaUpisa, setGodinaUpisa] = useState('');
  const [editId, setEditId] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchStudents();
  }, []);

  const fetchStudents = async () => {
    setLoading(true);
    try {
      const response = await getStudents();
      const data = response.data.map(s => ({
        ...s,
        id: s.id || s._id
      }));
      setStudents(data);
    } catch (error) {
      Alert.alert('Greška', 'Nije moguće učitati studente.');
      console.error(error);
    }
    setLoading(false);
  };

  const clearForm = () => {
    setIme('');
    setPrezime('');
    setBrojIndeksa('');
    setGodinaUpisa('');
    setEditId(null);
  };

  const handleAddOrEdit = async () => {
    if (!ime.trim() || !prezime.trim() || !brojIndeksa.trim() || !godinaUpisa.trim()) {
      Alert.alert('Greška', 'Popunite sva polja.');
      return;
    }

    setLoading(true);

    try {
      const studentData = {
        ime: ime.trim(),
        prezime: prezime.trim(),
        brojIndeksa: brojIndeksa.trim(),
        godinaUpisa: parseInt(godinaUpisa, 10)
      };

      if (editId === null) {
        await addStudent(studentData);
      } else {
        await updateStudent(editId, studentData);
      }
      await fetchStudents();
      clearForm();
    } catch (error) {
      Alert.alert('Greška', 'Operacija nije uspela.');
      console.error(error);
    }

    setLoading(false);
  };

  const handleDelete = async (id) => {
    setLoading(true);
    try {
      await deleteStudent(id);
      await fetchStudents();
      if (editId === id) clearForm();
    } catch (error) {
      Alert.alert('Greška', 'Brisanje nije uspelo.');
      console.error(error);
    }
    setLoading(false);
  };

  const handleEdit = (student) => {
  console.log('Student za izmenu:', student);
  setEditId(student.id);
  setIme(student.ime);
  setPrezime(student.prezime);
  setBrojIndeksa(student.brojIndeksa ? student.brojIndeksa.toString() : '');
  setGodinaUpisa(student.godinaUpisa ? student.godinaUpisa.toString() : '');
};

  if (loading) {
    return (
      <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator size="large" color="#0000ff" />
        <Text>Učitavanje...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Student CRUD</Text>

      <View style={styles.inputContainer}>
        <TextInput
          style={styles.input}
          placeholder="Ime"
          value={ime}
          onChangeText={setIme}
        />
        <TextInput
          style={styles.input}
          placeholder="Prezime"
          value={prezime}
          onChangeText={setPrezime}
        />
        <TextInput
          style={styles.input}
          placeholder="Broj indeksa"
          value={brojIndeksa}
          onChangeText={setBrojIndeksa}
        />
        <TextInput
          style={styles.input}
          placeholder="Godina upisa"
          keyboardType="numeric"
          value={godinaUpisa}
          onChangeText={setGodinaUpisa}
        />
      </View>

      <Button
        title={editId === null ? "Dodaj studenta" : "Sačuvaj izmene"}
        onPress={handleAddOrEdit}
      />

      <FlatList
        style={{ marginTop: 20 }}
        data={students}
        keyExtractor={item => item.id}
        renderItem={({ item }) => (
          <View style={styles.listItem}>
            <TouchableOpacity onPress={() => handleEdit(item)} style={{ flex: 1 }}>
              <Text style={styles.itemText}>{item.ime} {item.prezime} ({item.brojIndeksa}) - {item.godinaUpisa}</Text>
            </TouchableOpacity>
            <Button title="Obriši" color="red" onPress={() => handleDelete(item.id)} />
          </View>
        )}
        ListEmptyComponent={<Text style={{ marginTop: 20 }}>Nema studenata.</Text>}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20, paddingTop: 60 },
  title: { fontSize: 24, marginBottom: 20, fontWeight: 'bold', alignSelf: 'center' },
  inputContainer: { marginBottom: 10 },
  input: {
    borderWidth: 1,
    borderColor: '#777',
    paddingHorizontal: 10,
    marginBottom: 10,
    borderRadius: 4,
    height: 40,
  },
  listItem: {
    flexDirection: 'row',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderColor: '#ccc',
    alignItems: 'center',
  },
  itemText: { fontSize: 18 },
});