import api from "./api.js";

function readUser(response) {
  if (!response.data?.user) throw new Error("The server returned an invalid user response.");
  return response.data.user;
}

export async function registerUser({ fullName, email, password }) {
  const response = await api.post("/auth/register", { fullName, email, password });
  return readUser(response);
}

export async function loginUser({ email, password }) {
  const response = await api.post("/auth/login", { email, password });
  return readUser(response);
}

export async function logoutUser() {
  await api.post("/auth/logout");
}

export async function getCurrentUser() {
  const response = await api.get("/auth/me");
  return readUser(response);
}

export async function updateProfile({ fullName }) {
  const response = await api.patch("/auth/me", { fullName });
  return readUser(response);
}

export async function changePassword({ currentPassword, newPassword }) {
  await api.patch("/auth/password", { currentPassword, newPassword });
}
