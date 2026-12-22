
const API_URL = `${import.meta.env.VITE_API_URL || "http://localhost:5000"}/api`;

const getHeaders = () => {
  const token = localStorage.getItem("studyToken");

  return {
    "Content-Type": "application/json",
    Authorization: `Bearer ${token}`
  };
};

export const api = {
  // GET STUDY SESSIONS
  async getSessions() {
    const response = await fetch(`${API_URL}/study`, {
      method: "GET",
      headers: getHeaders()
    });

    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.message || "Failed to fetch study sessions");
    }

    return result;
  },

  // ADD STUDY SESSION
  async addSession(data) {
    const response = await fetch(`${API_URL}/study/add`, {
      method: "POST",
      headers: getHeaders(),
      body: JSON.stringify(data)
    });

    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.message || "Failed to add session");
    }

    return result;
  },

  // UPDATE STUDY SESSION
  async updateSession(id, data) {
    const response = await fetch(`${API_URL}/study/${id}`, {
      method: "PUT",
      headers: getHeaders(),
      body: JSON.stringify(data)
    });

    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.message || "Failed to update session");
    }

    return result;
  },

  // DELETE STUDY SESSION
  async deleteSession(id) {
    const response = await fetch(`${API_URL}/study/${id}`, {
      method: "DELETE",
      headers: getHeaders()
    });

    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.message || "Failed to delete session");
    }

    return result;
  }
};
