import { useState } from "react";
import FormField from "../../components/FormField";
import { useAuthErrorHandler } from "../../hooks/useAuthErrorHandler";
import { changePassword } from "../../services/api";

const MIN_LENGTH = 8; // same minimum as the backend

const EMPTY = { current: "", next: "", confirm: "" };

const ChangePassword = () => {
  const handleAuthError = useAuthErrorHandler();
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [error, setError] = useState("");
  const [done, setDone] = useState("");
  const [saving, setSaving] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => ({ ...prev, [name]: "" }));
    setDone("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setDone("");

    const found = {};
    if (!form.current) found.current = "Enter your current password.";
    if (form.next.length < MIN_LENGTH) found.next = `Use at least ${MIN_LENGTH} characters.`;
    else if (form.next === form.current) found.next = "Choose a password different from the current one.";
    if (form.confirm !== form.next) found.confirm = "The two passwords do not match.";
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setSaving(true);
    try {
      const data = await changePassword(form.current, form.next);
      setDone(data?.message || "Password changed.");
      setForm(EMPTY);
    } catch (err) {
      if (handleAuthError(err)) return;
      setError(err.message || "The password could not be changed.");
    }
    setSaving(false);
  };

  return (
    <>
      <div className="dash-head">
        <div>
          <h1>Change password</h1>
          <p>Replace the temporary password you were given.</p>
        </div>
      </div>

      {error && <div className="error">{error}</div>}
      {done && <div className="success">{done}</div>}

      <form onSubmit={handleSubmit} className="panel narrow-form" noValidate>
        <FormField label="Current password" name="current" type="password" value={form.current} onChange={handleChange} error={errors.current} autoComplete="current-password" />
        <FormField label="New password" name="next" type="password" value={form.next} onChange={handleChange} error={errors.next} autoComplete="new-password" hint={`At least ${MIN_LENGTH} characters.`} />
        <FormField label="Repeat new password" name="confirm" type="password" value={form.confirm} onChange={handleChange} error={errors.confirm} autoComplete="new-password" />
        <button type="submit" className="btn btn-primary" disabled={saving}>
          {saving ? "Saving..." : "Change password"}
        </button>
      </form>
    </>
  );
};

export default ChangePassword;
