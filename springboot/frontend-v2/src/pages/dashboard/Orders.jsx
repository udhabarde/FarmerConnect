import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import Icon from "../../components/Icon";
import OrderActions from "../../components/OrderActions";
import { useAuthErrorHandler } from "../../hooks/useAuthErrorHandler";
import { getMyOrders, getSellerOrders } from "../../services/api";
import { getRole } from "../../services/session";
import { formatDate, formatRupees } from "../../utils/format";
import { itemsSummary, orderStatusInfo, paymentStatusInfo } from "../../utils/orders";

// A buyer sees the orders they placed; a farmer sees the orders for their products and moves them along.
const Orders = () => {
  const location = useLocation();
  const handleAuthError = useAuthErrorHandler();
  const role = getRole();
  const farmer = role === "FARMER";
  const [orders, setOrders] = useState(null);
  const [error, setError] = useState("");
  const notice = location.state?.message;

  useEffect(() => {
    let cancelled = false;
    (farmer ? getSellerOrders() : getMyOrders())
      .then((data) => {
        if (!cancelled) setOrders(data);
      })
      .catch((err) => {
        if (cancelled || handleAuthError(err)) return;
        setError(err.message || "Could not load the orders.");
      });
    return () => {
      cancelled = true;
    };
  }, [farmer, handleAuthError]);

  const handleChanged = (updated) =>
    setOrders((prev) => prev.map((order) => (order.orderId === updated.orderId ? updated : order)));

  return (
    <>
      <div className="dash-head">
        <div>
          <h1>{farmer ? "Orders received" : "My orders"}</h1>
          <p>{farmer ? "Orders buyers placed for your products." : "Everything you have ordered."}</p>
        </div>
      </div>

      {notice && <div className="success">{notice}</div>}
      {error && <div className="error">{error}</div>}
      {!orders && !error && <p className="muted">Loading orders...</p>}

      {orders && orders.length === 0 && (
        <div className="empty">
          <Icon name="receipt" size={36} />
          <h2>No orders yet</h2>
          {farmer ? <p>Orders appear here as soon as a buyer orders one of your products.</p> : <p>Place an order from your cart and it will show up here.</p>}
          {!farmer && (
            <Link to="/dashboard/browse" className="btn btn-accent">
              Browse products
            </Link>
          )}
        </div>
      )}

      {orders && orders.length > 0 && (
        <div className="panel">
          <div className="table-wrap">
            <table className="requests-table">
              <thead>
                <tr>
                  <th>Order</th>
                  <th>Date</th>
                  <th>Items</th>
                  <th>Total</th>
                  <th>Payment</th>
                  <th>Status</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {orders.map((order) => {
                  const status = orderStatusInfo(order.status);
                  const payment = paymentStatusInfo(order.paymentStatus);
                  return (
                    <tr key={order.orderId}>
                      <td>
                        <Link to={`/dashboard/orders/${order.orderId}`}>#{order.orderId}</Link>
                      </td>
                      <td>{formatDate(order.createdAt)}</td>
                      <td className="order-items">{itemsSummary(order)}</td>
                      <td>{formatRupees(order.totalAmount)}</td>
                      <td>
                        <span className={`status ${payment.className}`}>{payment.label}</span>
                      </td>
                      <td>
                        <span className={`status ${status.className}`}>{status.label}</span>
                      </td>
                      <td>
                        <OrderActions order={order} role={role} onChanged={handleChanged} onError={setError} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </>
  );
};

export default Orders;
