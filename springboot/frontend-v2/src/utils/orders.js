// Labels and colours for order and payment statuses (the colours are the .status-* classes in App.css).
const ORDER_STATUS = {
  PLACED: { label: "Placed", className: "status-pending" },
  CONFIRMED: { label: "Confirmed", className: "status-verified" },
  PROCESSING: { label: "Processing", className: "status-verified" },
  SHIPPED: { label: "Shipped", className: "status-verified" },
  DELIVERED: { label: "Delivered", className: "status-approved" },
  CANCELLED: { label: "Cancelled", className: "status-rejected" },
};

const PAYMENT_STATUS = {
  PENDING_MANUAL: { label: "Pay on delivery", className: "status-pending" },
  PENDING: { label: "Awaiting payment", className: "status-pending" },
  PAID: { label: "Paid", className: "status-approved" },
  FAILED: { label: "Payment failed", className: "status-failed" },
  EXPIRED: { label: "Payment expired", className: "status-failed" },
};

export const orderStatusInfo = (status) => ORDER_STATUS[status] || { label: status, className: "" };
export const paymentStatusInfo = (status) => PAYMENT_STATUS[status] || { label: status, className: "" };

// What a farmer can do next with an order (the backend allows exactly these steps).
export const sellerActions = (status) => {
  switch (status) {
    case "PLACED":
      return [
        { status: "CONFIRMED", label: "Confirm", primary: true },
        { status: "CANCELLED", label: "Decline" },
      ];
    case "CONFIRMED":
      return [{ status: "PROCESSING", label: "Start processing", primary: true }];
    case "PROCESSING":
      return [{ status: "SHIPPED", label: "Mark shipped", primary: true }];
    case "SHIPPED":
      return [{ status: "DELIVERED", label: "Mark delivered", primary: true }];
    default:
      return [];
  }
};

// A buyer can cancel while the order is only placed and nothing was paid online.
export const buyerCanCancel = (order) =>
  order.status === "PLACED" && order.paymentStatus === "PENDING_MANUAL" && !order.paymentAttemptId;

export const itemsSummary = (order) =>
  order.items.map((item) => `${item.productName} × ${Number(item.quantity)} ${item.unit}`).join(", ");

export const shippingAddress = (order) =>
  [order.shippingLine1, order.shippingLine2, order.shippingCity, order.shippingState, order.shippingPincode]
    .filter(Boolean)
    .join(", ");
