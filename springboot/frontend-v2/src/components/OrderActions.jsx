import { useState } from "react";
import { useAuthErrorHandler } from "../hooks/useAuthErrorHandler";
import { cancelOrder, updateOrderStatus } from "../services/api";
import { buyerCanCancel, sellerActions } from "../utils/orders";

// The buttons an order offers: a buyer can cancel, a farmer can move it along.
// onChanged gets the updated order; onError gets a message to show.
const OrderActions = ({ order, role, onChanged, onError }) => {
  const handleAuthError = useAuthErrorHandler();
  const [busy, setBusy] = useState(false);

  const buttons =
    role === "FARMER"
      ? sellerActions(order.status)
      : buyerCanCancel(order)
        ? [{ status: "CANCELLED", label: "Cancel order" }]
        : [];

  if (buttons.length === 0) return null;

  const run = async (button) => {
    const cancelling = button.status === "CANCELLED";
    if (cancelling && !window.confirm("Cancel this order? The stock goes back to the farmer.")) return;
    setBusy(true);
    onError("");
    try {
      const updated = role === "FARMER" ? await updateOrderStatus(order.orderId, button.status) : await cancelOrder(order.orderId);
      onChanged(updated);
    } catch (err) {
      if (!handleAuthError(err)) onError(err.message || "The order could not be updated.");
    }
    setBusy(false);
  };

  return (
    <div className="button-row">
      {buttons.map((button) => (
        <button
          key={button.status}
          type="button"
          className={`btn btn-sm ${button.primary ? "btn-accent" : "btn-secondary"}`}
          disabled={busy}
          onClick={() => run(button)}
        >
          {button.label}
        </button>
      ))}
    </div>
  );
};

export default OrderActions;
