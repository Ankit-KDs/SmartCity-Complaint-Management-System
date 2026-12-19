export function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || '').trim());
}

export function isValidPhone(phone) {
  return /^[0-9]{10}$/.test(String(phone || '').trim());
}

export function isValidPassword(password) {
  return /^(?=.*[A-Za-z])(?=.*\d).{8,}$/.test(String(password || ''));
}

export function extractApiErrorMessage(error, fallback = 'Request failed') {
  return error?.response?.data?.message || fallback;
}

export function extractFieldErrors(error) {
  return error?.response?.data?.fieldErrors || {};
}
