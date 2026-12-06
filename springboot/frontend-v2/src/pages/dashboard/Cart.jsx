import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Icon from "../../components/Icon";
import ProductImage from "../../components/ProductImage";
import { useAuthErrorHandler } from "../../hooks/useAuthErrorHandler";
import { clearCart, getCart, getUserInformation, placeOrder, removeCartItem, setCartItem } from "../../services/api";
import { formatQuantity, formatRupees } from "../../utils/format";

const QUANTITY_REGEX = /^\d+(\.\d{1,3})?$/;

// The buyer's cart: change quantities, remove things, then place the order (pay on delivery).
const Cart = () => {
  const navigate = useNavigate();
  const handleAuthError = useAuthErrorHandler();
  const [cart, setCart] = useState(null);
  const [drafts, setDrafts] = useState({}); // productId -> quantity text being typed
  const [address, setAddress] = useState(undefined); // undefined while loading, null when none saved
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const showCart = (data) => {
    setCart(data);
    setDrafts(Object.fromEntries(data.items.map((item) => [item.productId, String(Number(item.quantity))])));
  };

  useEffect(() => {
    let cancelled = false;
    getCart()
      .then((data) => {
        if (!cancelled) showCart(data);
      })
      .catch((err) => {
        if (cancelled || handleAuthError(err)) return;
        setError(err.message || "Could not load your cart.");
      });
    getUserInformation()
      .then((info) => {
        if (cancelled) return;
        const hasAddress = info.addressLine1 && info.city && info.state && info.pincode;
        setAddress(
          hasAddress ? [info.addressLine1, info.addressLine2, info.city, info.state, info.pincode].filter(Boolean).join(", ") : null,
        );
      })
      .catch((err) => {
        if (cancelled || handleAuthError(err)) return;
        setAddress(null);
      });
    return () => {
      cancelled = true;
    };
  }, [handleAuthError]);

  // Runs one cart change; shows the backend's message when it is refused.
  const change = async (action) => {
    setBusy(true);
    setError("");
    try {
      showCart(await action());
    } catch (err) {
      if (!handleAuthError(err)) setError(err.message || "The cart could not be updated.");
    }
    setBusy(false);
  };

  const handleUpdate = (item) => {
    const text = drafts[item.productId];
    if (!QUANTITY_REGEX.test(text) || Number(text) <= 0) {
      setError("Enter a quantity above 0, with at most 3 decimals.");
      return;
    }
    change(() => setCartItem(item.productId, Number(text)));
  };

  const handlePlaceOrder = async () => {
    setBusy(true);
    setError("");
    try {
      const orders = await placeOrder();
      const message =
        orders.length === 1
          ? "Your order is placed. You pay when it is delivered."
          : `Your cart was split into ${orders.length} orders, one for each farmer. You pay when they are delivered.`;
      navigate("/dashboard/orders", { state: { message } });
    } catch (err) {
      if (!handleAuthError(err)) setError(err.message || "The order could not be placed.");
      setBusy(false);
    }
  };

  const empty = cart && cart.items.length === 0;
  const canOrder = cart && !empty && address;

  return (
    <>
      <div className="dash-head">
        <div>
          <h1>My cart</h1>
          <p>Check what you are buying before you place the order.</p>
        </div>
        {cart && !empty && (
          <button type="button" className="btn btn-back" disabled={busy} onClick={() => change(clearCart)}>
            Clear cart
          </button>
        )}
      </div>

      {error && <div className="error">{error}</div>}
      {!cart && !error && <p className="muted">Loading your cart...</p>}

      {empty && (
        <div className="empty">
          <Icon name="cart" size={36} />
          <h2>Your cart is empty</h2>
          <p>Find something fresh from a farmer.</p>
          <Link to="/dashboard/browse" className="btn btn-accent">
            Browse products
          </Link>
        </div>
      )}

      {cart && !empty && (
        <>
          <div className="panel">
            <div className="table-wrap">
              <table className="requests-table">
                <thead>
                  <tr>
                    <th>Product</th>
                    <th>Price</th>
                    <th>Quantity</th>
                    <th>Total</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {cart.items.map((item) => (
                    <tr key={item.productId}>
                      <td>
                        <div className="cart-product">
                          <span className="thumb thumb-static">
                            <ProductImage productId={item.productId} alt={item.productName} />
                          </span>
                          <Link to={`/dashboard/browse/${item.productId}`}>{item.productName}</Link>
                        </div>
                      </td>
                      <td>
                        {formatRupees(item.unitPrice)} per {item.unit}
                      </td>
                      <td>
                        <div className="cart-qty">
                          <input
                            className="form-input"
                            inputMode="decimal"
                            aria-label={`Quantity of ${item.productName} in ${item.unit}`}
                            value={drafts[item.productId] ?? ""}
                            onChange={(e) => setDrafts((prev) => ({ ...prev, [item.productId]: e.target.value }))}
                          />
                          <span className="muted">{item.unit}</span>
                          {Number(drafts[item.productId]) !== Number(item.quantity) && (
                            <button type="button" className="btn btn-secondary btn-sm" disabled={busy} onClick={() => handleUpdate(item)}>
                              Update
                            </button>
                          )}
                        </div>
                      </td>
                      <td>{formatRupees(item.lineTotal)}</td>
                      <td>
                        <button
                          type="button"
                          className="btn btn-back btn-sm"
                          disabled={busy}
                          onClick={() => change(() => removeCartItem(item.productId))}
                        >
                          Remove
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="panel">
            <dl className="info-list">
              <dt>Items</dt>
              <dd>{formatQuantity(cart.items.length)}</dd>
              <dt>Total</dt>
              <dd>
                <strong>{formatRupees(cart.totalAmount)}</strong>
              </dd>
              <dt>Payment</dt>
              <dd>Pay on delivery</dd>
              <dt>Deliver to</dt>
              <dd>{address === undefined ? "Loading..." : address || "No address saved on your account."}</dd>
            </dl>
            {address === null && (
              <p className="field-error">You need a saved delivery address before you can place an order.</p>
            )}
            <div className="button-row">
              <button type="button" className="btn btn-accent" disabled={busy || !canOrder} onClick={handlePlaceOrder}>
                {busy ? "Please wait..." : "Place order"}
              </button>
              <Link to="/dashboard/browse" className="btn btn-back">
                Keep shopping
              </Link>
            </div>
          </div>
        </>
      )}
    </>
  );
};

export default Cart;
