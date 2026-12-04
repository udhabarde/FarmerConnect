import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import FormField from "../components/FormField";
import { verifyOtp } from "../services/api";

const OTP_LENGTH = 4;

const VerifyOtp = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const requestId = location.state?.requestId;
  const phoneNumber = location.state?.phoneNumber;

  const [otp, setOtp] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);

  if (!requestId) {
    return (
      <div className="form-page">
        <h2>OTP Verification</h2>
        <div className="error">No request found. Please start a new registration.</div>
        <button onClick={() => navigate("/register")} className="btn btn-primary">
          Go to Registration
        </button>
      </div>
    );
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (otp.length !== OTP_LENGTH) {
      setError(`Enter the ${OTP_LENGTH}-digit OTP.`);
      return;
    }
    setLoading(true);
    setError("");
    try {
      setResult(await verifyOtp(requestId, otp));
    } catch (err) {
      setError(err.message || "Failed to verify OTP.");
    }
    setLoading(false);
  };

  return (
    <div className="form-page">
      <h2>OTP Verification</h2>
      {!result ? (
        <>
          <p>
            Enter the OTP sent to your mobile number: <strong>{phoneNumber}</strong>
          </p>

          {error && <div className="error">{error}</div>}

          <form onSubmit={handleSubmit} className="narrow-form">
            <FormField
              label="OTP"
              name="otp"
              type="text"
              value={otp}
              onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={OTP_LENGTH}
              required
            />
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? "Verifying..." : "Verify"}
            </button>
          </form>
        </>
      ) : (
        <>
          <div className="success">OTP verified successfully!</div>
          {result.userId ? (
            <div className="success-box">
              <h3>Your account is ready</h3>
              <p>Your User ID is:</p>
              <p className="request-id">{result.userId}</p>
              <p>Log in with this User ID and the password you chose. Please note the ID down.</p>
              <button onClick={() => navigate("/login")} className="btn btn-primary">
                Log in
              </button>
            </div>
          ) : (
            <div className="success-box">
              <h3>Registration Submitted!</h3>
              <p>Your Request ID is:</p>
              <p className="request-id">{requestId}</p>
              <p>Please save this ID to check your registration status later.</p>
              <button onClick={() => navigate("/")} className="btn btn-primary">
                Go to Home
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default VerifyOtp;
