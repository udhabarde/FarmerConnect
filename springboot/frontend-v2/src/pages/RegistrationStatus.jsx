import { useState } from "react";
import FormField from "../components/FormField";
import { getRequestStatusByPan } from "../services/api";

const RegistrationStatus = () => {
  const [pan, setPan] = useState("");
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSearch = async (e) => {
    e.preventDefault();
    const normalizedPan = pan.trim().toUpperCase();
    if (!normalizedPan) return;
    setLoading(true);
    setError("");
    setResult(null);
    try {
      setResult(await getRequestStatusByPan(normalizedPan));
    } catch (err) {
      setError(err.message || "No registration found for this PAN.");
    }
    setLoading(false);
  };

  return (
    <div className="form-page">
      <h2>Check Registration Status</h2>
      <form onSubmit={handleSearch} className="narrow-form">
        <FormField
          label="PAN Number"
          name="pan"
          type="text"
          value={pan}
          onChange={(e) => setPan(e.target.value)}
          maxLength={10}
          placeholder="ABCDE1234F"
          required
        />
        <button type="submit" className="btn btn-primary" disabled={loading}>
          {loading ? "Searching..." : "Check Status"}
        </button>
      </form>

      {error && <div className="error">{error}</div>}

      {result && (
        <div className="result-box">
          <h3>Registration Details</h3>
          <table>
            <tbody>
              <tr>
                <td><strong>Request ID</strong></td>
                <td>{result.requestId}</td>
              </tr>
              <tr>
                <td><strong>PAN Number</strong></td>
                <td>{result.panNumber}</td>
              </tr>
              <tr>
                <td><strong>Status</strong></td>
                <td>
                  <span className={`status status-${result.status?.toLowerCase()}`}>{result.status}</span>
                </td>
              </tr>
              {result.remarks && (
                <tr>
                  <td><strong>Remarks</strong></td>
                  <td>{result.remarks}</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default RegistrationStatus;
