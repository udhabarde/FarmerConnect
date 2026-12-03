import { useEffect, useState } from "react";
import { useAuthErrorHandler } from "../../hooks/useAuthErrorHandler";
import { getProfile } from "../../services/api";
import { maskPan } from "../../utils/format";

const ROLE_LABELS = { FARMER: "Farmer", USER: "Buyer", DELIVERY: "Delivery partner", ADMIN: "Administrator" };

const Row = ({ label, value }) => (
  <>
    <dt>{label}</dt>
    <dd>{value || "-"}</dd>
  </>
);

const Profile = () => {
  const handleAuthError = useAuthErrorHandler();
  const [profile, setProfile] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    getProfile()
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
  }, [handleAuthError]);

  return (
    <>
      <div className="dash-head">
        <div>
          <h1>My profile</h1>
          <p>The details you registered with.</p>
        </div>
      </div>

      {error && <div className="error">{error}</div>}
      {!profile && !error && <p className="muted">Loading your profile...</p>}

      {profile && (
        <>
          <div className="panel">
            <h2>Account</h2>
            <dl className="info-list">
              <Row label="User ID" value={profile.userId} />
              <Row label="Role" value={ROLE_LABELS[profile.role] || profile.role} />
              <Row label="PAN" value={maskPan(profile.panNumber)} />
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
            <h2>Address</h2>
            <dl className="info-list">
              <Row label="Line 1" value={profile.addressLine1} />
              <Row label="Line 2" value={profile.addressLine2} />
              <Row label="City" value={profile.city} />
              <Row label="State" value={profile.state} />
              <Row label="Pincode" value={profile.pincode} />
            </dl>
          </div>
        </>
      )}
    </>
  );
};

export default Profile;
