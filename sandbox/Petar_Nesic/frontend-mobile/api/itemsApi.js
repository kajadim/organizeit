const API_URL = "http://192.168.0.31:5221/api/items"; // koristi tvoju lokalnu IP adresu

export async function getItems() {
  const response = await fetch(API_URL);
  return await response.json();
}

export async function addItem(item) {
  const response = await fetch(API_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(item),
  });
  return await response.json();
}

export async function deleteItem(id) {
  await fetch(`${API_URL}/${id}`, {
    method: "DELETE",
  });
}

export async function updateItem(id, updatedItem) {
  const response = await fetch(`${API_URL}/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(updatedItem),
  });
  return await response.json();
}
