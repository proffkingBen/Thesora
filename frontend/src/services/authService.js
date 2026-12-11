import api from "./api.js";

// ASSUMPTIONS about your backend (change them here only):
// - PATCH /auth/me        body: { fullName }                       -> updates the profile
// - PATCH /auth/password  body: { currentPassword, newPassword }   -> changes the password

// Backends wrap data differently: { user }, { data: { user } }, or the user itself.
// This helper copes with all three so we only fix things in one place.
function extractUser(response) {
  const body = response.data;
  return body?.user ?? body?.data?.user ?? body?.data ?? body ?? null;
}

export async function registerUser({ fullName, email, password }) {
  // If your backend expects "name" instead of "fullName", change it here.
  const response = await api.post("/auth/register", { fullName, email, password });
  return extractUser(response);
}

export async function loginUser({ email, password }) {
  const response = await api.post("/auth/login", { email, password });
  return extractUser(response);
}

export async function logoutUser() {
  await api.post("/auth/logout");
}

export async function getCurrentUser() {
  const response = await api.get("/auth/me");
  return extractUser(response);
}

export async function updateProfile({ fullName }) {
  await api.patch("/auth/me", { fullName });
}

export async function changePassword({ currentPassword, newPassword }) {
  await api.patch("/auth/password", { currentPassword, newPassword });
}
