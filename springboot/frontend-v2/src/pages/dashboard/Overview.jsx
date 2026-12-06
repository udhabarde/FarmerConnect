import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuthErrorHandler } from "../../hooks/useAuthErrorHandler";
import { getProducts } from "../../services/api";
import { getRole, getUserId } from "../../services/session";
import { formatDate, formatQuantity, formatRupees } from "../../utils/format";
import Icon from "../../components/Icon";

const FarmerOverview = () => {
  const handleAuthError = useAuthErrorHandler();
  const [products, setProducts] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    getProducts()
      .then((data) => {
        if (!cancelled) setProducts(data);
      })
      .catch((err) => {
        if (cancelled || handleAuthError(err)) return;
        setError(err.message || "Could not load your products.");
      });
    return () => {
      cancelled = true;
    };
  }, [handleAuthError]);

  const categories = products ? new Set(products.map((p) => p.category.trim().toLowerCase())).size : 0;
  // Price is per unit, so price x quantity is the value of what is on hand, whatever the unit.
  const stockValue = products ? products.reduce((sum, p) => sum + Number(p.price) * Number(p.quantity), 0) : 0;
  const recent = products ? products.slice(0, 5) : [];

  return (
    <>
      <div className="dash-head">
        <div>
          <h1>Welcome back</h1>
          <p>Here is what you have listed for buyers.</p>
        </div>
        <Link to="/dashboard/products/new" className="btn btn-accent">
          <Icon name="plus" />
          Add a product
        </Link>
      </div>

      {error && <div className="error">{error}</div>}

      {!products && !error && <p className="muted">Loading your products...</p>}

      {products && (
        <>
          <div className="ledger">
            <div className="ledger-item">
              <span className="ledger-value">{products.length}</span>
              <span className="ledger-label">Products listed</span>
            </div>
            <div className="ledger-item">
              <span className="ledger-value">{categories}</span>
              <span className="ledger-label">Categories</span>
            </div>
            <div className="ledger-item">
              <span className="ledger-value">{formatRupees(stockValue)}</span>
              <span className="ledger-label">Value of stock in hand</span>
            </div>
          </div>

          {products.length === 0 ? (
            <div className="empty">
              <Icon name="box" size={36} />
              <h2>Nothing listed yet</h2>
              <p>Add your first product so buyers can find it.</p>
              <Link to="/dashboard/products/new" className="btn btn-primary">
                Add a product
              </Link>
            </div>
          ) : (
            <div className="panel">
              <h2>Recently updated</h2>
              <div className="table-wrap">
                <table className="requests-table">
                  <thead>
                    <tr>
                      <th>Product</th>
                      <th>Price</th>
                      <th>In stock</th>
                      <th>Updated</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recent.map((p) => (
                      <tr key={p.productId}>
                        <td>
                          <Link to={`/dashboard/products/${p.productId}/edit`}>{p.name}</Link>
                        </td>
                        <td>
                          {formatRupees(p.price)} / {p.unit}
                        </td>
                        <td>
                          {formatQuantity(p.quantity)} {p.unit}
                        </td>
                        <td>{formatDate(p.updatedAt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="panel-foot">
                <Link to="/dashboard/products">See all products</Link>
              </p>
            </div>
          )}
        </>
      )}
    </>
  );
};

const OtherOverview = () => (
  <>
    <div className="dash-head">
      <div>
        <h1>Welcome</h1>
        <p>You are logged in as {getUserId()}.</p>
      </div>
    </div>
    <div className="panel">
      <h2>Your account</h2>
      <p>
        Check your details under <Link to="/dashboard/profile">My profile</Link>, or change your password under{" "}
        <Link to="/dashboard/password">Change password</Link>.
      </p>
      {getRole() === "USER" && (
        <p>
          Looking for something to buy? <Link to="/dashboard/browse">Browse what farmers have listed</Link>, check your{" "}
          <Link to="/dashboard/cart">cart</Link> or follow your <Link to="/dashboard/orders">orders</Link>.
        </p>
      )}
      <p className="muted panel-foot">More tools for your role will appear here as they are added.</p>
    </div>
  </>
);

const Overview = () => (getRole() === "FARMER" ? <FarmerOverview /> : <OtherOverview />);

export default Overview;
