import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuthErrorHandler } from "../hooks/useAuthErrorHandler";
import { getAllRequests, getPendingRequests, getRequestById } from "../services/api";

const AdminDashboard = () => {
  const navigate = useNavigate();
  const handleAuthError = useAuthErrorHandler();
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [viewMode, setViewMode] = useState("all"); // "all" | "pending"

  // Bump to re-fetch the list (used by Search with an empty box and by Clear).
  const [reloadKey, setReloadKey] = useState(0);

  const reload = () => {
    setLoading(true);
    setError("");
    setReloadKey((key) => key + 1);
  };

  const selectView = (mode) => {
    setLoading(true);
    setError("");
    setViewMode(mode);
  };

  useEffect(() => {
    let cancelled = false;
    const loadRequests = viewMode === "pending" ? getPendingRequests : getAllRequests;

    loadRequests()
      .then((data) => {
        if (cancelled) return;
        setRequests(data);
        setLoading(false);
      })
      .catch((err) => {
        if (cancelled || handleAuthError(err)) return;
        setRequests([]);
        setError(err.message || "Failed to fetch requests.");
        setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [viewMode, reloadKey, handleAuthError]);

  const handleSearch = async (e) => {
    e.preventDefault();
    const query = searchQuery.trim();
    if (!query) {
      reload();
      return;
    }
    setLoading(true);
    setError("");
    try {
      if (/^\d+$/.test(query)) {
        // A number is a request ID
        setRequests([await getRequestById(query)]);
      } else {
        // Anything else is treated as a PAN
        const all = await getAllRequests();
        const matches = all.filter((r) => r.panNumber && r.panNumber.toUpperCase() === query.toUpperCase());
        if (matches.length === 0) {
          setRequests([]);
          setError("No request found for this PAN.");
        } else {
          setRequests(matches);
        }
      }
    } catch (err) {
      if (handleAuthError(err)) return;
      setRequests([]);
      setError(err.status === 404 ? "Request not found." : err.message);
    }
    setLoading(false);
  };

  const handleClear = () => {
    setSearchQuery("");
    reload();
  };

  return (
    <div className="form-page form-page-wide">
      <h2>Registration requests</h2>

      <div className="admin-controls">
        <form onSubmit={handleSearch} className="search-form">
          <input
            type="text"
            placeholder="Search by Request ID or PAN..."
            aria-label="Search by Request ID or PAN"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="form-input"
          />
          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading ? "Searching..." : "Search"}
          </button>
          <button type="button" className="btn btn-back" onClick={handleClear}>
            Clear
          </button>
        </form>

        <div className="view-toggle">
          <span className="view-label">View:</span>
          <button
            className={`btn ${viewMode === "all" ? "btn-primary" : "btn-back"}`}
            onClick={() => selectView("all")}
          >
            All Requests
          </button>
          <button
            className={`btn ${viewMode === "pending" ? "btn-primary" : "btn-back"}`}
            onClick={() => selectView("pending")}
          >
            Pending Only
          </button>
        </div>
      </div>

      {error && <div className="error">{error}</div>}

      {loading && <p>Loading...</p>}

      {!loading && requests.length === 0 && !error && <p>No requests found.</p>}

      {!loading && requests.length > 0 && (
        <div className="table-wrap">
        <table className="requests-table">
          <thead>
            <tr>
              <th>Request ID</th>
              <th>Name</th>
              <th>PAN</th>
              <th>Phone</th>
              <th>Status</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {requests.map((req) => (
              <tr key={req.requestId}>
                <td>{req.requestId}</td>
                <td>
                  {req.firstName} {req.lastName}
                </td>
                <td>{req.panNumber}</td>
                <td>{req.phoneNumber}</td>
                <td>
                  <span className={`status status-${req.verificationStatus?.toLowerCase()}`}>
                    {req.verificationStatus}
                  </span>
                </td>
                <td>
                  <button className="btn btn-primary" onClick={() => navigate(`/admin/request/${req.requestId}`)}>
                    View
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        </div>
      )}
    </div>
  );
};

export default AdminDashboard;
