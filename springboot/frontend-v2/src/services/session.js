// Login state lives in localStorage so it survives a page refresh.
// The token itself is validated by the backend on every admin / account request.
const KEYS = { token: "token", role: "userRole", userId: "userId" };

export const getToken = () => localStorage.getItem(KEYS.token);
export const getRole = () => localStorage.getItem(KEYS.role);
export const getUserId = () => localStorage.getItem(KEYS.userId);

export const saveSession = ({ token, role, userId }) => {
  localStorage.setItem(KEYS.token, token);
  localStorage.setItem(KEYS.role, role || "");
  localStorage.setItem(KEYS.userId, userId || "");
};

export const clearSession = () => {
  Object.values(KEYS).forEach((key) => localStorage.removeItem(key));
};
