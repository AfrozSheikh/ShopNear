import validator from 'validator';

export const validateEmail = (email) => {
  return validator.isEmail(email);
};

export const validatePassword = (password) => {
  const minLength = 8;
  const hasUpperCase = /[A-Z]/.test(password);
  const hasLowerCase = /[a-z]/.test(password);
  const hasNumbers = /\d/.test(password);
  const hasSpecialChar = /[!@#$%^&*(),.?":{}|<>]/.test(password);

  return {
    isValid: password.length >= minLength && hasUpperCase && hasLowerCase && hasNumbers && hasSpecialChar,
    errors: {
      length: password.length < minLength ? 'Password must be at least 8 characters' : null,
      upperCase: !hasUpperCase ? 'Password must contain at least one uppercase letter' : null,
      lowerCase: !hasLowerCase ? 'Password must contain at least one lowercase letter' : null,
      numbers: !hasNumbers ? 'Password must contain at least one number' : null,
      specialChar: !hasSpecialChar ? 'Password must contain at least one special character' : null,
    },
  };
};

export const validatePhone = (phone) => {
  return validator.isMobilePhone(phone, 'en-IN');
};

export const validatePincode = (pincode) => {
  return /^[1-9][0-9]{5}$/.test(pincode);
};

export const validateGST = (gst) => {
  return /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/.test(gst);
};

export const sanitizeInput = (input) => {
  if (typeof input === 'string') {
    return validator.escape(input.trim());
  }
  return input;
};

export const sanitizeObject = (obj) => {
  if (Array.isArray(obj)) {
    return obj.map((v) => sanitizeObject(v));
  }

  if (obj && typeof obj === 'object') {
    const sanitized = {};
    for (const [key, value] of Object.entries(obj)) {
      sanitized[key] = sanitizeObject(value);
    }
    return sanitized;
  }

  return sanitizeInput(obj);
};