const rupeesWhole = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });
const rupeesPaise = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", minimumFractionDigits: 2, maximumFractionDigits: 2 });
const plainNumber = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 3 });

// 32 -> Rs 32, 28.5 -> Rs 28.50 (paise only when there are some)
export const formatRupees = (value) => {
  const amount = Number(value) || 0;
  return Number.isInteger(amount) ? rupeesWhole.format(amount) : rupeesPaise.format(amount);
};

// Quantities can have decimals (2.5 kg); show them without trailing zeros.
export const formatQuantity = (value) => plainNumber.format(Number(value) || 0);

export const formatDate = (isoString) => {
  if (!isoString) return "-";
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return "-";
  return date.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
};

// ABCDE1234F -> ABCDE••••F (the full PAN is not needed on screen)
export const maskPan = (pan) => (pan && pan.length === 10 ? `${pan.slice(0, 5)}••••${pan.slice(9)}` : pan || "-");
