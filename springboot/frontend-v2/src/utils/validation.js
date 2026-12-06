// These rules mirror RegistrationValidator on the backend, so people see the problem
// before submitting. The backend still checks everything again.
export const MAX_FILE_SIZE = 3 * 1024 * 1024; // 3 MB
export const MIN_PASSWORD_LENGTH = 8;
const MAX_PASSWORD_LENGTH = 128;

const PAN_REGEX = /^[A-Z]{5}[0-9]{4}[A-Z]$/;
const IFSC_REGEX = /^[A-Z]{4}0[A-Z0-9]{6}$/;
const PINCODE_REGEX = /^[1-9][0-9]{5}$/;
const ACCOUNT_REGEX = /^[0-9]{9,18}$/;
const PHONE_REGEX = /^\+?[0-9]{10,15}$/;
const EMAIL_REGEX = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

export const isValidPan = (value) => PAN_REGEX.test(value);

// A buyer registers with a name, phone, email, address and password. Everyone else also gives PAN and bank details.
export const isBuyer = (role) => role === "USER";

// Trim text and put PAN / IFSC / email in the form the backend stores. Passwords are left exactly as typed.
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
  if (!PHONE_REGEX.test(values.phoneNumber)) errors.phoneNumber = "Enter 10 to 15 digits (a leading + is allowed).";
  if (!values.adrcLine1) errors.adrcLine1 = "Address line 1 is required.";
  if (!values.state) errors.state = "Choose a state.";
  if (!values.city) errors.city = "Choose a city or district.";
  if (!PINCODE_REGEX.test(values.pincode)) errors.pincode = "Choose a pincode.";
  if (!EMAIL_REGEX.test(values.emailId)) errors.emailId = "Enter a valid email address.";

  if (isBuyer(values.role)) {
    if (values.password.length < MIN_PASSWORD_LENGTH) {
      errors.password = `Use at least ${MIN_PASSWORD_LENGTH} characters.`;
    } else if (values.password.length > MAX_PASSWORD_LENGTH) {
      errors.password = `Use at most ${MAX_PASSWORD_LENGTH} characters.`;
    }
    if (values.confirmPassword !== values.password) errors.confirmPassword = "The two passwords do not match.";
    return errors;
  }

  if (!PAN_REGEX.test(values.panNumber)) errors.panNumber = "PAN must look like ABCDE1234F.";
  if (!ACCOUNT_REGEX.test(values.accountNumber)) errors.accountNumber = "Account number must be 9 to 18 digits.";
  if (!IFSC_REGEX.test(values.ifscCode)) errors.ifscCode = "IFSC must look like SBIN0001234.";
  return errors;
};

// Only the fields the backend expects for this role (a buyer never sends PAN or bank details).
export const toPayload = (values) =>
  isBuyer(values.role)
    ? {
        role: values.role,
        firstName: values.firstName,
        lastName: values.lastName,
        adrcLine1: values.adrcLine1,
        adrcLine2: values.adrcLine2,
        state: values.state,
        city: values.city,
        pincode: values.pincode,
        phoneNumber: values.phoneNumber,
        emailId: values.emailId,
        password: values.password,
      }
    : {
        role: values.role,
        firstName: values.firstName,
        lastName: values.lastName,
        panNumber: values.panNumber,
        adrcLine1: values.adrcLine1,
        adrcLine2: values.adrcLine2,
        state: values.state,
        city: values.city,
        pincode: values.pincode,
        phoneNumber: values.phoneNumber,
        emailId: values.emailId,
        accountNumber: values.accountNumber,
        ifscCode: values.ifscCode,
      };

// Returns an error message, or "" when the file is fine (or no file was chosen).
export const validatePdf = (file) => {
  if (!file) return "";
  if (file.size > MAX_FILE_SIZE) return "File size must not exceed 3 MB.";
  const looksLikePdf = file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");
  return looksLikePdf ? "" : "Only PDF files are allowed.";
};

// The address fields on their own (used when a user edits the address saved on their account).
export const validateAddress = (values) => {
  const errors = {};
  if (!values.adrcLine1.trim()) errors.adrcLine1 = "Address line 1 is required.";
  if (!values.state) errors.state = "Choose a state.";
  if (!values.city) errors.city = "Choose a city or district.";
  if (!PINCODE_REGEX.test(values.pincode)) errors.pincode = "Choose a pincode.";
  return errors;
};
