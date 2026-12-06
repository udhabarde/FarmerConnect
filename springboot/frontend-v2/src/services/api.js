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

// ----- Products (a farmer's own, or the catalog a buyer browses) -----

export const getProducts = () => request("/products", { auth: true });

export const getProduct = (id) => request(`/products/${encodeURIComponent(id)}`, { auth: true });

// formData: "product" JSON part + one or more "images" files (JPEG / PNG / WebP, max 3 MB each, up to 10).
// On update the images are optional; sending any replaces all of the product's current photos.
export const createProduct = (formData) => request("/products", { method: "POST", auth: true, body: formData });

export const updateProduct = (id, formData) =>
  request(`/products/${encodeURIComponent(id)}`, { method: "PUT", auth: true, body: formData });

// The image endpoint needs the login token, so <img src> cannot call it directly: fetch it as a Blob.
export const getProductImage = (id) => request(`/products/${encodeURIComponent(id)}/image`, { auth: true, blob: true });

// The photos of one product: [{ imageId, imageUrl, originalFilename, contentType }].
export const getProductImages = (id) => request(`/products/${encodeURIComponent(id)}/images`, { auth: true });

// Adds photos to what the product already has (10 in total at most).
export const addProductImages = (id, images) => {
  const formData = new FormData();
  images.forEach((image) => formData.append("images", image));
  return request(`/products/${encodeURIComponent(id)}/images`, { method: "POST", auth: true, body: formData });
};

export const getProductImageById = (productId, imageId) =>
  request(`/products/${encodeURIComponent(productId)}/images/${encodeURIComponent(imageId)}`, { auth: true, blob: true });

// ----- Catalog (what every farmer has listed, for buyers) -----

// { categories, productTypes, cities, states } - the values that exist, for the filter drop-downs.
export const getCatalogFilters = () => request("/products/catalog/filters", { auth: true });

// params: search, category, type, city, state, pincode, minPrice, maxPrice, inStock, nearMe, page, size, sortBy, sortDirection.
// Empty values are left out. Returns { products, page, size, totalElements, totalPages, hasNext }.
export const searchCatalog = (params) => {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== "" && value !== null && value !== undefined && value !== false) query.set(key, String(value));
  });
  return request(`/products/catalog/search?${query.toString()}`, { auth: true });
};

// ----- Buyer details -----

// The logged-in buyer's name, email, phone and address.
export const getUserInformation = () => request("/users", { auth: true });

// ----- Cart (buyers) -----

// { items: [{ productId, productName, imageUrl, unitPrice, quantity, unit, lineTotal }], totalAmount }
export const getCart = () => request("/cart", { auth: true });

// Sets (not adds to) the quantity of one product in the cart; a product that is not in the cart yet is added.
export const setCartItem = (productId, quantity) =>
  request(`/cart/items/${encodeURIComponent(productId)}`, { method: "PUT", auth: true, body: { quantity } });

export const removeCartItem = (productId) =>
  request(`/cart/items/${encodeURIComponent(productId)}`, { method: "DELETE", auth: true });

export const clearCart = () => request("/cart/items", { method: "DELETE", auth: true });

// ----- Orders -----

// Pay on delivery: turns the whole cart into one order per seller. Returns the new orders.
export const placeOrder = () => request("/orders/place", { method: "POST", auth: true });

// A buyer's own orders.
export const getMyOrders = () => request("/orders", { auth: true });

// The orders other people placed for a farmer's products.
export const getSellerOrders = () => request("/orders/seller", { auth: true });

export const getOrder = (id) => request(`/orders/${encodeURIComponent(id)}`, { auth: true });

// A buyer cancels an order that is still PLACED.
export const cancelOrder = (id) => request(`/orders/${encodeURIComponent(id)}/cancel`, { method: "POST", auth: true });

// A farmer moves an order on: CONFIRMED, PROCESSING, SHIPPED, DELIVERED (or CANCELLED while it is PLACED).
export const updateOrderStatus = (id, status) =>
  request(`/orders/${encodeURIComponent(id)}/status`, { method: "PUT", auth: true, body: { status } });

// ----- Profile -----

// Changes the address saved on the logged-in account (farmer, buyer or delivery partner).
// address: { adrcLine1, adrcLine2, state, city, pincode }. Returns the refreshed profile.
export const updateAddress = (address) => request("/auth/profile", { method: "PUT", auth: true, body: address });
