// These rules mirror RegistrationValidator on the backend, so people see the problem
// before submitting. The backend still checks everything again.
export const MAX_FILE_SIZE = 3 * 1024 * 1024; // 3 MB

const PAN_REGEX = /^[A-Z]{5}[0-9]{4}[A-Z]$/;
const IFSC_REGEX = /^[A-Z]{4}0[A-Z0-9]{6}$/;
const PINCODE_REGEX = /^[1-9][0-9]{5}$/;
const ACCOUNT_REGEX = /^[0-9]{9,18}$/;
const PHONE_REGEX = /^\+?[0-9]{10,15}$/;
const EMAIL_REGEX = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

export const isValidPan = (value) => PAN_REGEX.test(value);

// Trim text and put PAN / IFSC / email in the form the backend stores.
export const normalizeRegistration = (form) => ({
  ...form,
  firstName: form.firstName.trim(),
  lastName: form.lastName.trim(),
  panNumber: form.panNumber.trim().toUpperCase(),
  adrcLine1: form.adrcLine1.trim(),
  adrcLine2: form.adrcLine2.trim(),
  state: form.state.trim(),
  city: form.city.trim(),
  pincode: form.pincode.trim(),
  phoneNumber: form.phoneNumber.trim(),
  emailId: form.emailId.trim().toLowerCase(),
  accountNumber: form.accountNumber.trim(),
  ifscCode: form.ifscCode.trim().toUpperCase(),
});

// Expects normalized values. Returns an object like { panNumber: "message" } - empty when valid.
export const validateRegistration = (values) => {
  const errors = {};
  if (!values.firstName) errors.firstName = "First name is required.";
  if (!values.lastName) errors.lastName = "Last name is required.";
  if (!PAN_REGEX.test(values.panNumber)) errors.panNumber = "PAN must look like ABCDE1234F.";
  if (!values.adrcLine1) errors.adrcLine1 = "Address line 1 is required.";
  if (!values.state) errors.state = "State is required.";
  if (!values.city) errors.city = "City is required.";
  if (!PINCODE_REGEX.test(values.pincode)) errors.pincode = "Pincode must be 6 digits.";
  if (!PHONE_REGEX.test(values.phoneNumber)) errors.phoneNumber = "Enter 10 to 15 digits (a leading + is allowed).";
  if (!EMAIL_REGEX.test(values.emailId)) errors.emailId = "Enter a valid email address.";
  if (!ACCOUNT_REGEX.test(values.accountNumber)) errors.accountNumber = "Account number must be 9 to 18 digits.";
  if (!IFSC_REGEX.test(values.ifscCode)) errors.ifscCode = "IFSC must look like SBIN0001234.";
  return errors;
};

// Returns an error message, or "" when the file is fine (or no file was chosen).
export const validatePdf = (file) => {
  if (!file) return "";
  if (file.size > MAX_FILE_SIZE) return "File size must not exceed 3 MB.";
  const looksLikePdf = file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");
  return looksLikePdf ? "" : "Only PDF files are allowed.";
};
