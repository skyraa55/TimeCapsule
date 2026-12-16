// Client-side checks mirror the server rules so people get instant feedback.
// The server remains the source of truth.
export const validateEmail = (v = '') => {
  if (!v.trim()) return 'Enter your email address';
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) ? '' : 'Enter a valid email address';
};

export const validatePassword = (v = '') => {
  if (!v) return 'Enter a password';
  if (v.length < 8) return 'Use at least 8 characters';
  if (!/[A-Za-z]/.test(v)) return 'Include at least one letter';
  if (!/\d/.test(v)) return 'Include at least one number';
  return '';
};

export const validateName = (v = '') => {
  const t = v.trim();
  if (t.length < 2) return 'Enter your name (at least 2 characters)';
  return t.length > 60 ? 'Name must be 60 characters or fewer' : '';
};

export const hasErrors = (errors) => Object.values(errors).some(Boolean);

// Turn the API's [{ field, message }] into { field: message }.
export const fieldErrorsFromApi = (err) =>
  Object.fromEntries((err?.errors || []).map((e) => [e.field, e.message]));
