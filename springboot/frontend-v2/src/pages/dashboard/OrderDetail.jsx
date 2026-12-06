import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import OrderActions from "../../components/OrderActions";
import { useAuthErrorHandler } from "../../hooks/useAuthErrorHandler";
import { getOrder } from "../../services/api";
import { getRole } from "../../services/session";
import { formatDate, formatQuantity, formatRupees } from "../../utils/format";
import { orderStatusInfo, paymentStatusInfo, shippingAddress } from "../../utils/orders";

// One order in full: what was bought, where it goes and where it stands.
const OrderDetail = () => {
  const { id } = useParams();
  const handleAuthError = useAuthErrorHandler();
  const role = getRole();
  const farmer = role === "FARMER";
  const [order, setOrder] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    getOrder(id)
      .then((data) => {
        if (!cancelled) setOrder(data);
      })
      .catch((err) => {
        if (cancelled || handleAuthError(err)) return;
        setError(err.status === 404 ? "This order was not found." : err.message || "Could not load the order.");
      });
    return () => {
      cancelled = true;
    };
  }, [id, handleAuthError]);

  const back = (
    <Link to="/dashboard/orders" className="btn btn-back">
      Back to orders
    </Link>
  );

  if (!order) {
    return error ? (
      <>
        <div className="error">{error}</div>
        {back}
      </>
    ) : (
      <p className="muted">Loading the order...</p>
    );
  }

  const status = orderStatusInfo(order.status);
  const payment = paymentStatusInfo(order.paymentStatus);

  return (
    <>
      <div className="dash-head">
        <div>
          <h1>Order #{order.orderId}</h1>
          <p>Placed on {formatDate(order.createdAt)}</p>
        </div>
        {back}
      </div>

      {error && <div className="error">{error}</div>}

      <div className="detail">
        <div className="panel">
          <div className="table-wrap">
            <table className="requests-table">
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Price</th>
                  <th>Quantity</th>
                  <th>Total</th>
                </tr>
              </thead>
              <tbody>
                {order.items.map((item) => (
                  <tr key={item.productId}>
                    <td>{item.productName}</td>
                    <td>
                      {formatRupees(item.unitPrice)} per {item.unit}
                    </td>
                    <td>
                      {formatQuantity(item.quantity)} {item.unit}
                    </td>
                    <td>{formatRupees(item.lineTotal)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="order-total">
            Total <strong>{formatRupees(order.totalAmount)}</strong>
          </p>
        </div>

        <div className="panel">
          <dl className="info-list">
            <dt>Status</dt>
            <dd>
              <span className={`status ${status.className}`}>{status.label}</span>
            </dd>
            <dt>Payment</dt>
            <dd>
              <span className={`status ${payment.className}`}>{payment.label}</span>
            </dd>
            <dt>{farmer ? "Buyer ID" : "Seller ID"}</dt>
            <dd>{farmer ? order.buyerUserId : order.sellerUserId}</dd>
            <dt>Deliver to</dt>
            <dd>{shippingAddress(order)}</dd>
          </dl>
          <OrderActions order={order} role={role} onChanged={setOrder} onError={setError} />
        </div>
      </div>
    </>
  );
};

export default OrderDetail;
