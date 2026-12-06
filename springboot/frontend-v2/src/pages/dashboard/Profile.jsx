import { useEffect, useState } from "react";
import FormField from "../../components/FormField";
import LocationFields from "../../components/LocationFields";
import { useAuthErrorHandler } from "../../hooks/useAuthErrorHandler";
import { getProfile, getUserInformation, updateAddress } from "../../services/api";
import { getRole } from "../../services/session";
import { maskPan } from "../../utils/format";
import { validateAddress } from "../../utils/validation";

const ROLE_LABELS = { FARMER: "Farmer", USER: "Buyer", DELIVERY: "Delivery partner", ADMIN: "Administrator" };

const Row = ({ label, value }) => (
  <>
    <dt>{label}</dt>
    <dd>{value || "-"}</dd>
  </>
);

const addressForm = (profile) => ({
  adrcLine1: profile.addressLine1 || "",
  adrcLine2: profile.addressLine2 || "",
  state: profile.state || "",
  city: profile.city || "",
  pincode: profile.pincode || "",
});

const Profile = () => {
  const handleAuthError = useAuthErrorHandler();
  const [profile, setProfile] = useState(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  // Address editing: the form values, field errors, and whether the form is open or saving.
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState(null);
  const [errors, setErrors] = useState({});
  const [saveError, setSaveError] = useState("");
  const [saving, setSaving] = useState(false);

  const role = getRole();
  const buyer = role === "USER";

  useEffect(() => {
    let cancelled = false;
    // A buyer's details (name, email, phone, address) come from the users endpoint; everyone else uses the profile one.
    (buyer ? getUserInformation() : getProfile())
      .then((data) => {
        if (!cancelled) setProfile(data);
      })
      .catch((err) => {
        if (cancelled || handleAuthError(err)) return;
        setError(err.status === 404 ? "No profile details are stored for this account." : err.message || "Could not load your profile.");
      });
    return () => {
      cancelled = true;
    };
  }, [handleAuthError, buyer]);

  const startEditing = () => {
    setForm(addressForm(profile));
    setErrors({});
    setSaveError("");
    setNotice("");
    setEditing(true);
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => ({ ...prev, [name]: "" }));
  };

  // State, city and pincode come from the dropdowns, which report the fields that changed.
  const handleLocationChange = (patch) => {
    setForm((prev) => ({ ...prev, ...patch }));
    setErrors((prev) => ({ ...prev, ...Object.fromEntries(Object.keys(patch).map((key) => [key, ""])) }));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaveError("");
    const found = validateAddress(form);
    setErrors(found);
    if (Object.values(found).some(Boolean)) {
      setSaveError("Please fix the highlighted fields.");
      return;
    }

    setSaving(true);
    try {
      const updated = await updateAddress({
        adrcLine1: form.adrcLine1.trim(),
        adrcLine2: form.adrcLine2.trim(),
        state: form.state,
        city: form.city,
        pincode: form.pincode,
      });
      // Keep the rest of the profile (a buyer's name, for example) and take only the address from the answer.
      setProfile((prev) => ({
        ...prev,
        addressLine1: updated.addressLine1,
        addressLine2: updated.addressLine2,
        city: updated.city,
        state: updated.state,
        pincode: updated.pincode,
      }));
      setEditing(false);
      setNotice("Your address was updated.");
    } catch (err) {
      if (!handleAuthError(err)) setSaveError(err.message || "The address could not be saved.");
    }
    setSaving(false);
  };

  return (
    <>
      <div className="dash-head">
        <div>
          <h1>My profile</h1>
          <p>The details you registered with.</p>
        </div>
      </div>

      {notice && <div className="success">{notice}</div>}
      {error && <div className="error">{error}</div>}
      {!profile && !error && <p className="muted">Loading your profile...</p>}

      {profile && (
        <>
          <div className="panel">
            <h2>Account</h2>
            <dl className="info-list">
              <Row label="User ID" value={profile.userId} />
              <Row label="Role" value={ROLE_LABELS[profile.role] || profile.role} />
              {buyer && <Row label="Name" value={profile.fullName} />}
              {!buyer && <Row label="PAN" value={maskPan(profile.panNumber)} />}
            </dl>
          </div>

          <div className="panel">
            <h2>Contact</h2>
            <dl className="info-list">
              <Row label="Email" value={profile.emailId} />
              <Row label="Phone" value={profile.phoneNumber} />
            </dl>
          </div>

          <div className="panel">
            <div className="panel-head">
              <h2>Address</h2>
              {!editing && role !== "ADMIN" && (
                <button type="button" className="btn btn-secondary btn-sm" onClick={startEditing}>
                  Edit address
                </button>
              )}
            </div>

            {!editing && (
              <dl className="info-list">
                <Row label="Line 1" value={profile.addressLine1} />
                <Row label="Line 2" value={profile.addressLine2} />
                <Row label="City" value={profile.city} />
                <Row label="State" value={profile.state} />
                <Row label="Pincode" value={profile.pincode} />
              </dl>
            )}

            {editing && (
              <form onSubmit={handleSave} noValidate>
                {saveError && <div className="error">{saveError}</div>}
                <FormField label="Address line 1" name="adrcLine1" value={form.adrcLine1} onChange={handleChange} error={errors.adrcLine1} maxLength={200} />
                <FormField label="Address line 2 (optional)" name="adrcLine2" value={form.adrcLine2} onChange={handleChange} error={errors.adrcLine2} maxLength={200} />
                <LocationFields values={form} errors={errors} onChange={handleLocationChange} />
                <div className="button-row">
                  <button type="submit" className="btn btn-accent" disabled={saving}>
                    {saving ? "Saving..." : "Save address"}
                  </button>
                  <button type="button" className="btn btn-back" disabled={saving} onClick={() => setEditing(false)}>
                    Cancel
                  </button>
                </div>
              </form>
            )}
          </div>
        </>
      )}
    </>
  );
};

export default Profile;
