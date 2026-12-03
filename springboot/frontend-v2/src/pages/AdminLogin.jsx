import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import FormField from "../components/FormField";
import { login } from "../services/api";
import { saveSession } from "../services/session";

const Login = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [userId, setUserId] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState(location.state?.message || "");
  const [loading, setLoading] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});

  const handleSubmit = async (e) => {
    e.preventDefault();
    const trimmedUserId = userId.trim();

    const errors = {};
    if (!trimmedUserId) errors.userId = "User ID is required.";
    if (!password) errors.password = "Password is required.";
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setLoading(true);
    setError("");
    try {
      const data = await login(trimmedUserId, password);
      saveSession({ token: data.token, role: data.role, userId: data.userId || trimmedUserId });
      navigate(data.role === "ADMIN" ? "/admin" : "/dashboard", { replace: true });
    } catch (err) {
      setError(err.message || "Login failed. Please check your credentials and try again.");
    }
    setLoading(false);
  };

  return (
    <div className="form-page">
      <h2>Log in</h2>
      <form onSubmit={handleSubmit} className="narrow-form" noValidate>
        {error && <div className="error">{error}</div>}

        <FormField
          label="User ID"
          name="userId"
          type="text"
          value={userId}
          onChange={(e) => {
            setUserId(e.target.value);
            setFieldErrors((prev) => ({ ...prev, userId: "" }));
          }}
          error={fieldErrors.userId}
          autoComplete="username"
        />

        <FormField
          label="Password"
          name="password"
          type="password"
          value={password}
          onChange={(e) => {
            setPassword(e.target.value);
            setFieldErrors((prev) => ({ ...prev, password: "" }));
          }}
          error={fieldErrors.password}
          autoComplete="current-password"
        />

        <button type="submit" className="btn btn-primary" disabled={loading}>
          {loading ? "Logging in..." : "Log in"}
        </button>
      </form>
    </div>
  );
};

export default Login;
