import React, { useEffect, useMemo, useState, useCallback } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  RefreshControl,
} from "react-native";
import API from "@/src/API/api";
import type { Product } from "@/src/types";

type Form = { id?: string; name: string; description: string; price: string };

export default function ProductsScreen() {
  const [form, setForm] = useState<Form>({ name: "", description: "", price: "" });
  const [items, setItems] = useState<Product[]>([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [listOpen, setListOpen] = useState(true);
  const isEdit = !!form.id;

  const canSubmit = useMemo(
    () => form.name.trim() && form.description.trim() && form.price.trim(),
    [form]
  );

  const setField = <K extends keyof Form>(k: K, v: Form[K]) =>
    setForm((s) => ({ ...s, [k]: v }));

  const resetForm = () => setForm({ name: "", description: "", price: "" });

  const priceToNumber = (input: string) => {
    const n = Number((input || "").replace(",", ".").replace(/\s+/g, ""));
    return Number.isFinite(n) ? n : 0;
    // (backend dobija decimalu sa tačkom; rešava “zarez” locale)
  };

  const fetchAll = async () => {
    setLoading(true);
    try {
      // GET /api/ProductContoller
      const { data } = await API.get<Product[]>("/ProductContoller");
      setItems(data ?? []);
    } catch (e: any) {
      Alert.alert("Error", e?.message ?? "Failed to fetch products");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAll();
  }, []);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await fetchAll();
    } finally {
      setRefreshing(false);
    }
  }, []);

  const onCreate = async () => {
    try {
      // POST /api/ProductContoller
      await API.post("/ProductContoller", {
        name: form.name.trim(),
        description: form.description.trim(),
        price: priceToNumber(form.price),
      });
      resetForm();
      await fetchAll();
      Alert.alert("Success", "Product created.");
    } catch (e: any) {
      Alert.alert("Error", e?.response?.data || e?.message || "Create failed");
    }
  };

  const onUpdate = async () => {
    if (!form.id) return;
    try {
      // PUT /api/ProductContoller/{id}
      await API.put(`/ProductContoller/${form.id}`, {
        id: form.id,
        name: form.name.trim(),
        description: form.description.trim(),
        price: priceToNumber(form.price),
      });
      resetForm();
      await fetchAll();
      Alert.alert("Success", "Product updated.");
    } catch (e: any) {
      Alert.alert("Error", e?.response?.data || e?.message || "Update failed");
    }
  };

  const onDelete = async (id?: string) => {
    const targetId = id ?? form.id;
    if (!targetId) return;
    Alert.alert("Confirm", "Delete this product?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          try {
            // DELETE /api/ProductContoller/{id}
            await API.delete(`/ProductContoller/${targetId}`);
            if (targetId === form.id) resetForm();
            await fetchAll();
            Alert.alert("Deleted", "Product removed.");
          } catch (e: any) {
            Alert.alert("Error", e?.response?.data || e?.message || "Delete failed");
          }
        },
      },
    ]);
  };

  const pickForEdit = (p: Product) => {
    setForm({
      id: p.id,
      name: p.name ?? "",
      description: p.description ?? "",
      price: (p.price ?? 0).toString(),
    });
  };

  const testConnection = async () => {
    try {
      // GET /api/ProductContoller/test-connection
      const { data } = await API.get("/ProductContoller/test-connection");
      Alert.alert("API", String(data));
    } catch (e: any) {
      Alert.alert("API", e?.message || "Failed");
    }
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <View style={{ flex: 1, padding: 16, backgroundColor: "#0f172a" }}>
        <View style={{ flexDirection: "row", justifyContent: "space-between", marginBottom: 8 }}>
          <Text style={styles.title}>{isEdit ? "Edit Product" : "Create Product"}</Text>
          <TouchableOpacity onPress={testConnection} style={styles.healthBtn}>
            <Text style={{ color: "white", fontWeight: "700" }}>Test</Text>
          </TouchableOpacity>
        </View>

        {/* FORM */}
        <View style={styles.card}>
          <Text style={styles.label}>Name</Text>
          <TextInput
            value={form.name}
            onChangeText={(t) => setField("name", t)}
            placeholder="Product name"
            style={styles.input}
          />

          <Text style={styles.label}>Description</Text>
          <TextInput
            value={form.description}
            onChangeText={(t) => setField("description", t)}
            placeholder="Short description"
            style={[styles.input, { height: 90, textAlignVertical: "top" }]}
            multiline
          />

          <Text style={styles.label}>Price</Text>
          <TextInput
            value={form.price}
            onChangeText={(t) => setField("price", t)}
            placeholder="e.g. 12.50"
            keyboardType="decimal-pad"
            style={styles.input}
          />

          <View style={{ flexDirection: "row", marginTop: 16, flexWrap: "wrap" }}>
            {!isEdit ? (
              <Btn label="Create" onPress={onCreate} disabled={!canSubmit} color="#3b82f6" />
            ) : (
              <>
                <Btn label="Update" onPress={onUpdate} disabled={!canSubmit} color="#10b981" />
                <Btn label="Cancel" onPress={resetForm} color="#6b7280" />
                <Btn label="Delete" onPress={() => onDelete()} color="#ef4444" />
              </>
            )}
            <Btn
              label={listOpen ? "Hide list" : "Show list"}
              onPress={() => setListOpen((v) => !v)}
              color="#111827"
            />
          </View>
        </View>

        {/* LIST */}
        {listOpen && (
          <View style={{ flex: 1, marginTop: 8 }}>
            {loading ? (
              <ActivityIndicator />
            ) : (
              <FlatList
                data={items}
                keyExtractor={(it) => it.id}
                refreshControl={
                  <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
                }
                contentContainerStyle={{ paddingBottom: 24 }}
                renderItem={({ item }) => (
                  <View style={styles.row}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.rowTitle}>{item.name || "Unnamed"}</Text>
                      <Text style={styles.rowDesc}>{item.description || "-"}</Text>
                    </View>
                    <View>
                      <Text style={styles.price}>
                        ${typeof item.price === "number" ? item.price.toFixed(2) : "N/A"}
                      </Text>
                      <View style={{ flexDirection: "row", marginTop: 6 }}>
                        <SmallBtn label="Edit" onPress={() => pickForEdit(item)} color="#22c55e" />
                        <SmallBtn label="Del" onPress={() => onDelete(item.id)} color="#ef4444" />
                      </View>
                    </View>
                  </View>
                )}
              />
            )}
          </View>
        )}
      </View>
    </KeyboardAvoidingView>
  );
}

function Btn({
  label,
  onPress,
  disabled,
  color,
}: {
  label: string;
  onPress?: () => void;
  disabled?: boolean;
  color: string;
}) {
  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={disabled}
      style={{
        backgroundColor: color,
        paddingHorizontal: 14,
        paddingVertical: 10,
        borderRadius: 8,
        marginRight: 8,
        marginTop: 8,
        opacity: disabled ? 0.5 : 1,
      }}
    >
      <Text style={{ color: "white", fontWeight: "700" }}>{label}</Text>
    </TouchableOpacity>
  );
}

function SmallBtn({
  label,
  onPress,
  color,
}: {
  label: string;
  onPress?: () => void;
  color: string;
}) {
  return (
    <TouchableOpacity
      onPress={onPress}
      style={{
        backgroundColor: color,
        paddingHorizontal: 10,
        paddingVertical: 8,
        borderRadius: 8,
        marginRight: 6,
      }}
    >
      <Text style={{ color: "white", fontWeight: "700" }}>{label}</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 24, fontWeight: "800", color: "white", marginBottom: 12 },
  healthBtn: {
    backgroundColor: "#0ea5e9",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    alignSelf: "flex-start",
  },
  card: { backgroundColor: "white", borderRadius: 12, padding: 16 },
  label: { marginTop: 8, marginBottom: 6, color: "#374151", fontWeight: "600" },
  input: {
    borderWidth: 1,
    borderColor: "#d1d5db",
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: "white",
  },
  row: {
    backgroundColor: "white",
    borderRadius: 12,
    padding: 16,
    marginVertical: 6,
    flexDirection: "row",
  },
  rowTitle: { fontSize: 16, fontWeight: "700", color: "#111827" },
  rowDesc: { color: "#6b7280", marginTop: 4, maxWidth: 220 },
  price: { fontSize: 16, fontWeight: "800", color: "#2563eb", textAlign: "right" },
});
