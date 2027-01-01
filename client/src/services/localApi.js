// --- Local API Request Helper ---
// Handles HTTP requests to the backend and error handling
async function request(url, options = {}) {
  const res = await fetch(url, {
    headers: { "Content-Type": "application/json", ...options.headers },
    ...options,
  });

  if (res.status === 204) return null;

  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || data.errors || "Console transmission failed");
  }
  return data;
}

// --- Local API Endpoints ---
// Provides functions for interacting with the backend API
export const api = {
  // Auth & Profile
  checkSession: () => request("/api/check_session"),
  login: (creds) => request("/api/login", { method: "POST", body: JSON.stringify(creds) }),
  signup: (creds) => request("/api/signup", { method: "POST", body: JSON.stringify(creds) }),
  logout: () => request("/api/logout", { method: "DELETE" }),
  updateProfile: (userId, updates) =>
    request(`/api/users/${userId}`, { method: "PATCH", body: JSON.stringify(updates) }),
  planetaryTravel: (userId) =>
    request("/api/planetary-travel", { method: "POST", body: JSON.stringify({ user_id: userId }) }),

  uploadAvatar: async (userId, file) => {
    const formData = new FormData();
    formData.append("avatar_file", file);

    const res = await fetch(`/api/users/${userId}/avatar`, {
      method: "POST",
      body: formData,
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || "Avatar upload failed");
    }
    return data;
  },

  // Missions & Objectives
  getMissions: (userId) => request(`/api/missions?user_id=${userId}`),
  createMission: (payload) => request("/api/missions", { method: "POST", body: JSON.stringify(payload) }),
  updateMission: (id, updates) =>
    request(`/api/missions/${id}`, { method: "PATCH", body: JSON.stringify(updates) }),
  deleteMission: (id) => request(`/api/missions/${id}`, { method: "DELETE" }),

  createObjective: (payload) =>
    request("/api/objectives", { method: "POST", body: JSON.stringify(payload) }),
  updateObjective: (id, updates) =>
    request(`/api/objectives/${id}`, { method: "PATCH", body: JSON.stringify(updates) }),
  deleteObjective: (id) => request(`/api/objectives/${id}`, { method: "DELETE" }),

  // Notes (Mission Log)
  getNotes: (userId) => request(`/api/notes?user_id=${userId}`),
  createNote: (payload) => request("/api/notes", { method: "POST", body: JSON.stringify(payload) }),
  updateNote: (id, updates) =>
    request(`/api/notes/${id}`, { method: "PATCH", body: JSON.stringify(updates) }),
  deleteNote: (id) => request(`/api/notes/${id}`, { method: "DELETE" }),

  // Ship's Journal
  getJournal: (userId) => request(`/api/journal?user_id=${userId}`),
  createJournal: (payload) => request("/api/journal", { method: "POST", body: JSON.stringify(payload) }),
  updateJournal: (id, updates) =>
    request(`/api/journal/${id}`, { method: "PATCH", body: JSON.stringify(updates) }),
  deleteJournal: (id) => request(`/api/journal/${id}`, { method: "DELETE" }),

  // Recipes
  getRecipes: () => request("/api/recipes"),
  createRecipe: (payload) => request("/api/recipes", { method: "POST", body: JSON.stringify(payload) }),
  updateRecipe: (id, updates) =>
    request(`/api/recipes/${id}`, { method: "PATCH", body: JSON.stringify(updates) }),
  deleteRecipe: (id) => request(`/api/recipes/${id}`, { method: "DELETE" }),

  // Onboard Computer (AI Assistant)
  analyzeMission: (mission, userPrompt, chatHistory = []) =>
    request("/api/assistant-analysis", {
      method: "POST",
      body: JSON.stringify({ mission, user_prompt: userPrompt, chat_history: chatHistory }),
    }),

  // NASA Subspace Sensor Feed
  getApod: () => request("/api/nasa/apod"),
};