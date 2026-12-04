import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useAuthErrorHandler } from "../hooks/useAuthErrorHandler";
import { adminDecision, downloadDocument, getRequestById } from "../services/api";

const MAX_REMARKS_LENGTH = 1000;

const DETAIL_ROWS = [
  ["Request ID", "requestId"],
  ["Role", "role"],
  ["First Name", "firstName"],
  ["Last Name", "lastName"],
  ["PAN Number", "panNumber"],
  ["Address Line 1", "adrcLine1"],
  ["Address Line 2", "adrcLine2"],
  ["State", "state"],
  ["City", "city"],
  ["Pincode", "pincode"],
  ["Phone Number", "phoneNumber"],
  ["Email", "emailId"],
  ["Account Number", "accountNumber"],
  ["IFSC Code", "ifscCode"],
];

const AdminRequestDetail = () => {
  const navigate = useNavigate();
  const { id } = useParams();
  const handleAuthError = useAuthErrorHandler();

  const [request, setRequest] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [remarks, setRemarks] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [downloading, setDownloading] = useState({ PAN: false, BANK: false });
  const [decisionResult, setDecisionResult] = useState(null);

  useEffect(() => {
    let cancelled = false;

    const loadRequest = async () => {
      setLoading(true);
      setError("");
      try {
        const data = await getRequestById(id);
        if (cancelled) return;
        setRequest(data);
        setRemarks(data.remarks || "");
      } catch (err) {
        if (cancelled || handleAuthError(err)) return;
        setError(err.status === 404 ? "Request not found." : err.message || "Failed to fetch request details.");
      }
      setLoading(false);
    };

    loadRequest();
    return () => {
      cancelled = true;
    };
  }, [id, handleAuthError]);

  const handleDownload = async (type) => {
    setDownloading((prev) => ({ ...prev, [type]: true }));
    setError("");
    try {
      const blob = await downloadDocument(id, type);
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `${id}_${type}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => window.URL.revokeObjectURL(url), 1000);
    } catch (err) {
      if (handleAuthError(err)) return;
      setError(err.status === 404 ? "Document not found." : err.message || "Document could not be downloaded.");
    }
    setDownloading((prev) => ({ ...prev, [type]: false }));
  };

  const handleDecision = async (status) => {
    setSubmitting(true);
    setError("");
    try {
      const data = await adminDecision(id, status, remarks.trim());
      setRequest((prev) => ({ ...prev, verificationStatus: status, remarks: remarks.trim() }));
      setDecisionResult(data);
    } catch (err) {
      if (handleAuthError(err)) return;
      setError(err.message || "Failed to update decision.");
    }
    setSubmitting(false);
  };

  if (loading) {
    return (
      <div className="form-page">
        <p>Loading...</p>
      </div>
    );
  }

  if (!request) {
    return (
      <div className="form-page">
        <button onClick={() => navigate("/admin")} className="btn btn-back">
          &larr; Back
        </button>
        <div className="error">{error || "Request not found."}</div>
      </div>
    );
  }

  const status = request.verificationStatus;
  const isFinal = status === "APPROVED" || status === "REJECTED";
  const canDecide = status === "VERIFIED" && !decisionResult;

  return (
    <div className="form-page">
      <h2>Request Details</h2>
      <button onClick={() => navigate("/admin")} className="btn btn-back">
        &larr; Back to Dashboard
      </button>

      {error && <div className="error">{error}</div>}

      {decisionResult && (
        <div className="success-box">
          <p>
            <strong>{decisionResult.message}</strong>
          </p>
          {decisionResult.userId && (
            <div className="credentials-box">
              <p>Login details for the applicant:</p>
              <p>
                User ID: <span className="credential">{decisionResult.userId}</span>
              </p>
              {decisionResult.temporaryPassword ? (
                <>
                  <p>
                    Temporary password: <span className="credential">{decisionResult.temporaryPassword}</span>
                  </p>
                  <p className="hint">
                    Note these down and pass them to the applicant now. The password is stored only in hashed form,
                    so it cannot be shown again.
                  </p>
                </>
              ) : (
                <p className="hint">The applicant chose their own password while registering.</p>
              )}
            </div>
          )}
          <button onClick={() => navigate("/admin")} className="btn btn-primary">
            Back to Dashboard
          </button>
        </div>
      )}

      <div className="result-box">
        <table>
          <tbody>
            {DETAIL_ROWS.map(([label, key]) => (
              <tr key={key}>
                <td><strong>{label}</strong></td>
                <td>{request[key] || "-"}</td>
              </tr>
            ))}
            <tr>
              <td><strong>Status</strong></td>
              <td>
                <span className={`status status-${status?.toLowerCase()}`}>{status}</span>
              </td>
            </tr>
            {request.remarks && (
              <tr>
                <td><strong>Existing Remarks</strong></td>
                <td>{request.remarks}</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {(request.panDocumentId || request.bankDocumentId) && (
        <div className="result-box">
          <h3 className="box-title">Uploaded Documents</h3>
          <div className="button-row">
            {request.panDocumentId && (
              <button
                className="btn btn-secondary"
                onClick={() => handleDownload("PAN")}
                disabled={downloading.PAN}
              >
                {downloading.PAN ? "Downloading..." : "Download PAN Document"}
              </button>
            )}
            {request.bankDocumentId && (
              <button
                className="btn btn-secondary"
                onClick={() => handleDownload("BANK")}
                disabled={downloading.BANK}
              >
                {downloading.BANK ? "Downloading..." : "Download Bank Document"}
              </button>
            )}
          </div>
        </div>
      )}

      {canDecide && (
        <div className="decision-section">
          <h3>Admin Decision</h3>
          <div className="form-group">
            <label htmlFor="field-remarks">Remarks</label>
            <textarea
              id="field-remarks"
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              rows={4}
              maxLength={MAX_REMARKS_LENGTH}
              className="form-input"
              placeholder="Write your remarks here..."
            />
          </div>
          <div className="button-row">
            <button className="btn btn-approve" onClick={() => handleDecision("APPROVED")} disabled={submitting}>
              {submitting ? "Processing..." : "Approve"}
            </button>
            <button className="btn btn-reject" onClick={() => handleDecision("REJECTED")} disabled={submitting}>
              {submitting ? "Processing..." : "Reject"}
            </button>
          </div>
        </div>
      )}

      {!canDecide && !decisionResult && (
        <div className="success-box">
          {isFinal ? (
            <p>
              This request has already been <strong>{status}</strong>.
            </p>
          ) : (
            <p>
              This request is <strong>{status}</strong>. It can be approved or rejected once the applicant has
              verified the OTP.
            </p>
          )}
        </div>
      )}
    </div>
  );
};

export default AdminRequestDetail;
