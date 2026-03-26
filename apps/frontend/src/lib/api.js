const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:4000/api";

const TOKEN_KEY = "crm-auth-token";

function readToken() {
  return localStorage.getItem(TOKEN_KEY);
}

async function parseResponse(response) {
  const text = await response.text();

  if (!text) {
    return null;
  }

  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

async function request(path, options = {}) {
  const token = options.auth === false ? null : readToken();
  const response = await fetch(`${API_BASE_URL}${path}`, {
    method: options.method || "GET",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    },
    body: options.body ? JSON.stringify(options.body) : undefined,
  });

  const data = await parseResponse(response);

  if (!response.ok) {
    throw new Error(data?.message || "Something went wrong");
  }

  return data;
}

export const api = {
  getToken() {
    return readToken();
  },
  setToken(token) {
    localStorage.setItem(TOKEN_KEY, token);
  },
  clearToken() {
    localStorage.removeItem(TOKEN_KEY);
  },
  health() {
    return request("/health", { auth: false });
  },
  session() {
    return request("/session");
  },
  login(payload) {
    return request("/auth/login", {
      method: "POST",
      body: payload,
      auth: false,
    });
  },
  register(payload) {
    return request("/auth/register", {
      method: "POST",
      body: payload,
      auth: false,
    });
  },
  dashboard() {
    return request("/dashboard/summary");
  },
  leads(filters = {}) {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([key, value]) => {
      if (value) params.set(key, value);
    });

    const query = params.toString() ? `?${params.toString()}` : "";
    return request(`/leads${query}`);
  },
  updateLead(leadId, payload) {
    return request(`/leads/${leadId}`, {
      method: "PATCH",
      body: payload,
    });
  },
  deleteLead(leadId) {
    return request(`/leads/${leadId}`, {
      method: "DELETE",
    });
  },
  integrations() {
    return request("/integrations");
  },
  sendTestLead(pluginKey, payload) {
    return request(`/integrations/${pluginKey}/test`, {
      method: "POST",
      body: { payload },
    });
  },
};
