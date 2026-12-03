import { clearSession, getToken } from "./session";

// In development the Vite proxy forwards /api to http://localhost:8080 (see vite.config.js).
// For a production build set VITE_API_BASE_URL, e.g. http://localhost:8080/api/v1
const BASE_URL = import.meta.env.VITE_API_BASE_URL || "/api/v1";

export class ApiError extends Error {
  constructor(message, status, data = null) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.data = data;
  }
}

const readJson = (res) => res.json().catch(() => null);

const defaultMessage = (status) => {
  if (status === 401) return "Please log in again.";
  if (status === 403) return "You do not have permission to do this.";
  if (status === 404) return "Not found.";
  return "Something went wrong. Please try again.";
};

// One place that builds the request, talks to the backend and turns failures into ApiError.
// Callers get parsed JSON (or a Blob) back on success and a readable error message on failure.
async function request(path, { method = "GET", body, auth = false, blob = false } = {}) {
  const headers = {};
  let payload = body;

  if (body !== undefined && !(body instanceof FormData)) {
    headers["Content-Type"] = "application/json";
    payload = JSON.stringify(body);
  }
  if (auth) {
    const token = getToken();
    if (token) headers.Authorization = `Bearer ${token}`;
  }

  let res;
  try {
    res = await fetch(`${BASE_URL}${path}`, { method, headers, body: payload });
  } catch {
    throw new ApiError("Cannot reach the server. Please check that the backend is running.", 0);
  }

  if (!res.ok) {
    const data = await readJson(res);
    if (auth && res.status === 401) clearSession();
    throw new ApiError(data?.message || defaultMessage(res.status), res.status, data);
  }

  return blob ? res.blob() : readJson(res);
}

// ----- Registration (public) -----

// formData: "registration" JSON part + optional "panDocument" / "bankDocument" PDFs
export const submitRegistration = (formData) => request("/request", { method: "POST", body: formData });

export const verifyOtp = (requestId, otp) =>
  request("/verify-otp", { method: "POST", body: { requestId, otp } });

export const getRequestStatusByPan = (panNumber) =>
  request(`/request/status/${encodeURIComponent(panNumber)}`);

// ----- Login (any role) -----

export const login = (userId, password) =>
  request("/auth/login", { method: "POST", body: { userId, password } });

// ----- Admin -----

export const getAllRequests = () => request("/admin/requests", { auth: true });

export const getPendingRequests = () => request("/admin/requests/pending", { auth: true });

export const getRequestById = (id) => request(`/admin/requests/${encodeURIComponent(id)}`, { auth: true });

export const adminDecision = (reqId, status, remarks) =>
  request("/admin/requests/decision", {
    method: "POST",
    auth: true,
    body: { req_id: Number(reqId), status, remarks },
  });

// type: "PAN" or "BANK"
export const downloadDocument = (requestId, type) =>
  request(`/admin/documents/${encodeURIComponent(requestId)}/${type}`, { auth: true, blob: true });

// ----- Any logged-in user -----

export const getProfile = () => request("/auth/profile", { auth: true });

export const changePassword = (currentPassword, newPassword) =>
  request("/auth/password", { method: "PUT", auth: true, body: { currentPassword, newPassword } });

// ----- Products (the logged-in user's own) -----

export const getProducts = () => request("/products", { auth: true });

export const getProduct = (id) => request(`/products/${encodeURIComponent(id)}`, { auth: true });

// formData: "product" JSON part + "image" file (JPEG / PNG / WebP, max 3 MB). The image is optional on update.
export const createProduct = (formData) => request("/products", { method: "POST", auth: true, body: formData });

export const updateProduct = (id, formData) =>
  request(`/products/${encodeURIComponent(id)}`, { method: "PUT", auth: true, body: formData });

// The image endpoint needs the login token, so <img src> cannot call it directly: fetch it as a Blob.
export const getProductImage = (id) => request(`/products/${encodeURIComponent(id)}/image`, { auth: true, blob: true });
