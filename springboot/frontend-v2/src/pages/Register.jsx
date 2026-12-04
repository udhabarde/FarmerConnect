import { useState } from "react";
import { useNavigate } from "react-router-dom";
import FormField from "../components/FormField";
import LocationFields from "../components/LocationFields";
import { getRequestStatusByPan, submitRegistration } from "../services/api";
import {
  isBuyer,
  isValidPan,
  MIN_PASSWORD_LENGTH,
  normalizeRegistration,
  toPayload,
  validatePdf,
  validateRegistration,
} from "../utils/validation";

// A PAN in one of these states cannot be registered again (rejected / failed requests can).
const BLOCKING_STATUSES = ["PENDING", "VERIFIED", "APPROVED"];

const EMPTY_FORM = {
  role: "FARMER",
  firstName: "",
  lastName: "",
  panNumber: "",
  adrcLine1: "",
  adrcLine2: "",
  state: "",
  city: "",
  pincode: "",
  phoneNumber: "",
  emailId: "",
  accountNumber: "",
  ifscCode: "",
  password: "",
  confirmPassword: "",
};

const Register = () => {
  const navigate = useNavigate();
  const [form, setForm] = useState(EMPTY_FORM);
  const [fieldErrors, setFieldErrors] = useState({});
  const [panDocument, setPanDocument] = useState(null);
  const [bankDocument, setBankDocument] = useState(null);
  const [panDocError, setPanDocError] = useState("");
  const [bankDocError, setBankDocError] = useState("");
  const [panChecking, setPanChecking] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const buyer = isBuyer(form.role);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setFieldErrors((prev) => ({ ...prev, [name]: "" }));
  };

  // Switching role keeps what was typed (name, phone) but clears old messages.
  const handleRoleChange = (e) => {
    handleChange(e);
    setFieldErrors({});
    setError("");
  };

  const handleLocationChange = (patch) => {
    setForm((prev) => ({ ...prev, ...patch }));
    setFieldErrors((prev) => ({ ...prev, ...Object.fromEntries(Object.keys(patch).map((key) => [key, ""])) }));
  };

  const handlePanBlur = async () => {
    const pan = form.panNumber.trim().toUpperCase();
    if (!isValidPan(pan)) return; // the format message is shown on submit
    setPanChecking(true);
    try {
      const data = await getRequestStatusByPan(pan);
      if (BLOCKING_STATUSES.includes(data.status)) {
        setFieldErrors((prev) => ({
          ...prev,
          panNumber: `A registration with this PAN already exists (status: ${data.status}).`,
        }));
      }
    } catch {
      // 404 means the PAN is new, which is what we want. Other errors surface on submit.
    }
    setPanChecking(false);
  };

  const handleFileChange = (setFile, setFileError) => (e) => {
    const file = e.target.files[0];
    const message = validatePdf(file);
    setFileError(message);
    setFile(file && !message ? file : null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    const values = normalizeRegistration(form);
    const errors = validateRegistration(values);
    if (!buyer && fieldErrors.panNumber && !errors.panNumber) errors.panNumber = fieldErrors.panNumber;
    setFieldErrors(errors);
    const documentProblem = !buyer && (panDocError || bankDocError);
    if (Object.values(errors).some(Boolean) || documentProblem) {
      setError("Please fix the highlighted problems before submitting.");
      return;
    }

    setLoading(true);
    try {
      const formData = new FormData();
      formData.append("registration", new Blob([JSON.stringify(toPayload(values))], { type: "application/json" }));
      if (!buyer) {
        if (panDocument) formData.append("panDocument", panDocument);
        if (bankDocument) formData.append("bankDocument", bankDocument);
      }

      const data = await submitRegistration(formData);
      navigate("/verify-otp", { state: { requestId: data.requestId, phoneNumber: values.phoneNumber } });
    } catch (err) {
      setError(err.message || "Failed to submit registration.");
    }
    setLoading(false);
  };

  const field = (name, label, extra = {}) => (
    <FormField
      label={label}
      name={name}
      value={form[name]}
      onChange={handleChange}
      error={fieldErrors[name]}
      {...extra}
    />
  );

  return (
    <div className="form-page">
      <h2>{buyer ? "Create a buyer account" : "New registration"}</h2>
      {error && <div className="error">{error}</div>}

      <form onSubmit={handleSubmit} noValidate>
        <fieldset className="form-section">
          <legend>About you</legend>
          <FormField label="I am registering as" name="role">
            <select id="field-role" name="role" value={form.role} onChange={handleRoleChange} className="form-input">
              <option value="FARMER">Farmer (I grow and sell produce)</option>
              <option value="USER">Buyer</option>
              <option value="DELIVERY">Delivery partner</option>
            </select>
          </FormField>
          <p className="muted form-note">
            {buyer
              ? "Buyers only need a name, a phone number and a password. Your account is ready as soon as you confirm the OTP."
              : "Our team checks your details before your account is approved."}
          </p>

          <div className="form-grid">
            {field("firstName", "First name", { type: "text", maxLength: 100 })}
            {field("lastName", "Last name", { type: "text", maxLength: 100 })}
          </div>

          {!buyer && (
            <>
              {field("panNumber", "PAN number", {
                type: "text",
                maxLength: 10,
                placeholder: "ABCDE1234F",
                onBlur: handlePanBlur,
                hint: panChecking ? "Checking PAN..." : undefined,
              })}

              <FormField
                label="PAN document (PDF, up to 3 MB)"
                name="panDocument"
                error={panDocError}
                hint={panDocument ? `Selected: ${panDocument.name}` : undefined}
              >
                <input
                  id="field-panDocument"
                  type="file"
                  accept="application/pdf"
                  className="form-input form-file"
                  onChange={handleFileChange(setPanDocument, setPanDocError)}
                />
              </FormField>
            </>
          )}
        </fieldset>

        {!buyer && (
          <fieldset className="form-section">
            <legend>Address</legend>
            {field("adrcLine1", "Address line 1", { type: "text", maxLength: 200 })}
            {field("adrcLine2", "Address line 2", { type: "text", maxLength: 200 })}
            <LocationFields values={form} errors={fieldErrors} onChange={handleLocationChange} />
          </fieldset>
        )}

        <fieldset className="form-section">
          <legend>Contact</legend>
          <div className="form-grid">
            {field("phoneNumber", "Phone number", {
              type: "tel",
              maxLength: 16,
              placeholder: "9876543210",
              hint: buyer ? "We send the OTP to this number." : undefined,
            })}
            {!buyer && field("emailId", "Email", { type: "email", maxLength: 200 })}
          </div>
        </fieldset>

        {buyer && (
          <fieldset className="form-section">
            <legend>Password</legend>
            <div className="form-grid">
              {field("password", "Password", {
                type: "password",
                autoComplete: "new-password",
                maxLength: 128,
                hint: `At least ${MIN_PASSWORD_LENGTH} characters.`,
              })}
              {field("confirmPassword", "Repeat password", {
                type: "password",
                autoComplete: "new-password",
                maxLength: 128,
              })}
            </div>
          </fieldset>
        )}

        {!buyer && (
          <fieldset className="form-section">
            <legend>Bank details</legend>
            <div className="form-grid">
              {field("accountNumber", "Account number", { type: "text", inputMode: "numeric", maxLength: 18 })}
              {field("ifscCode", "IFSC code", { type: "text", maxLength: 11, placeholder: "SBIN0001234" })}
            </div>

            <FormField
              label="Bank document (PDF, up to 3 MB)"
              name="bankDocument"
              error={bankDocError}
              hint={bankDocument ? `Selected: ${bankDocument.name}` : undefined}
            >
              <input
                id="field-bankDocument"
                type="file"
                accept="application/pdf"
                className="form-input form-file"
                onChange={handleFileChange(setBankDocument, setBankDocError)}
              />
            </FormField>
          </fieldset>
        )}

        <button type="submit" className="btn btn-accent" disabled={loading}>
          {loading ? "Submitting..." : buyer ? "Create account" : "Submit registration"}
        </button>
      </form>
    </div>
  );
};

export default Register;
