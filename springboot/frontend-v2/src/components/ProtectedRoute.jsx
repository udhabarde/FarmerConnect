import { Navigate } from "react-router-dom";
import { getRole, getToken } from "../services/session";

// Keeps logged-out visitors (and the wrong role) away from pages they cannot use.
// The backend enforces the same rules; this just avoids showing a broken page first.
// roles: optional list of allowed roles. Anyone logged in may enter when it is left out.
const ProtectedRoute = ({ roles, children }) => {
  if (!getToken()) {
    return <Navigate to="/login" replace />;
  }
  const role = getRole();
  if (roles && !roles.includes(role)) {
    return <Navigate to={role === "ADMIN" ? "/admin" : "/dashboard"} replace />;
  }
  return children;
};

export default ProtectedRoute;
