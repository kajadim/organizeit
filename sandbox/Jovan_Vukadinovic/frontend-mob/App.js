import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  TextInput,
  Button,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Alert,
} from "react-native";
import { getBooks, addBook, updateBook, deleteBook } from "./api.js";

export default function App() {
  const [books, setBooks] = useState([]);
  const [naziv, setNaziv] = useState("");
  const [autor, setAutor] = useState("");
  const [isbn, setIsbn] = useState("");
  const [godina, setGodina] = useState("");
  const [editId, setEditId] = useState(null);
  const [loading, setLoading] = useState(false);
  const [q, setQ] = useState("");

  const filtered = books.filter((b) =>
    `${b.naziv ?? ""} ${b.autor ?? ""} ${b.isbn ?? ""} ${b.godina ?? ""}`
      .toLowerCase()
      .includes(q.trim().toLowerCase())
  );

  useEffect(() => {
    fetchBooks();
  }, []);

  const fetchBooks = async () => {
    setLoading(true);
    try {
      const data = await getBooks();
      const normalized = (data || []).map((k) => ({
        ...k,
        id: k.id || k._id,
      }));
      setBooks(normalized);
    } catch (error) {
      Alert.alert("Greška", "Nije moguće učitati knjige.");
      console.error(error);
    }
    setLoading(false);
  };

  const clearForm = () => {
    setNaziv("");
    setAutor("");
    setIsbn("");
    setGodina("");
    setEditId(null);
  };

  const handleAddOrEdit = async () => {
    if (!naziv.trim() || !autor.trim() || !isbn.trim() || !godina.trim()) {
      Alert.alert("Greška", "Popunite sva polja.");
      return;
    }

    const godinaNum = parseInt(godina, 10);
    if (Number.isNaN(godinaNum)) {
      Alert.alert("Greška", "Godina mora biti broj.");
      return;
    }

    setLoading(true);
    try {
      const bookData = {
        naziv: naziv.trim(),
        autor: autor.trim(),
        isbn: isbn.trim(),
        godina: godinaNum,
      };

      if (editId == null) {
        await addBook(bookData);
      } else {
        await updateBook(editId, bookData);
      }
      await fetchBooks();
      clearForm();
    } catch (error) {
      Alert.alert("Greška", "Operacija nije uspela.");
      console.error(error);
    }
    setLoading(false);
  };

  const handleDelete = async (id) => {
    setLoading(true);
    try {
      await deleteBook(id);
      await fetchBooks();
      if (editId === id) clearForm();
    } catch (error) {
      Alert.alert("Greška", "Brisanje nije uspelo.");
      console.error(error);
    }
    setLoading(false);
  };

  const handleEdit = (book) => {
    setEditId(book.id);
    setNaziv(book.naziv ?? "");
    setAutor(book.autor ?? "");
    setIsbn(book.isbn ? String(book.isbn) : "");
    setGodina(book.godina ? String(book.godina) : "");
  };

  if (loading) {
    return (
      <View
        style={[
          styles.container,
          { justifyContent: "center", alignItems: "center" },
        ]}
      >
        <ActivityIndicator size="large" />
        <Text>Učitavanje...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.h1}>Knjige</Text>

      <TextInput
        style={styles.input}
        placeholder="Pretraga..."
        value={q}
        onChangeText={setQ}
      />

      <View style={styles.inputContainer}>
        <TextInput
          style={styles.input}
          placeholder="Naziv"
          value={naziv}
          onChangeText={setNaziv}
        />
        <TextInput
          style={styles.input}
          placeholder="Autor"
          value={autor}
          onChangeText={setAutor}
        />
        <TextInput
          style={styles.input}
          placeholder="ISBN"
          value={isbn}
          onChangeText={setIsbn}
        />
        <TextInput
          style={styles.input}
          placeholder="Godina"
          keyboardType="numeric"
          value={godina}
          onChangeText={setGodina}
        />
      </View>

      <Button
        title={editId == null ? "Dodaj knjigu" : "Sačuvaj izmene"}
        onPress={handleAddOrEdit}
      />

      <FlatList
        style={{ marginTop: 20 }}
        data={filtered}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <View style={styles.listItem}>
            <TouchableOpacity
              onPress={() => handleEdit(item)}
              style={{ flex: 1 }}
            >
              <Text style={styles.itemText}>
                {item.naziv} — {item.autor} ({item.isbn}) · {item.godina}
              </Text>
            </TouchableOpacity>
            <Button
              title="Obriši"
              color="red"
              onPress={() => handleDelete(item.id)}
            />
          </View>
        )}
        ListEmptyComponent={<Text style={{ marginTop: 20 }}>Nema knjiga.</Text>}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  h1: { fontSize: 22, fontWeight: "700", marginBottom: 8 },
  container: {
    flex: 1,
    padding: 20,
    paddingTop: 60,
    backgroundColor: "#f6f7fb",
  },
  inputContainer: { marginBottom: 10 },
  input: {
    borderWidth: 1,
    borderColor: "#e5e7eb",
    backgroundColor: "#fff",
    paddingHorizontal: 10,
    marginBottom: 10,
    borderRadius: 10,
    height: 44,
  },
  listItem: {
    backgroundColor: "#fff",
    borderRadius: 14,
    paddingHorizontal: 12,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: "#e5e7eb",
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 10,
  },
  itemText: { fontSize: 16 },
});
