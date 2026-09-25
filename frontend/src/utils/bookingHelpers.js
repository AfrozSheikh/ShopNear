// 'YYYY-MM-DD' for the user's local calendar day. toISOString() is UTC, so in
// India it still returns yesterday until 05:30 — never use it for dates here.
export const localDateString = (date = new Date()) => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

// One line for a booking's service address ({ street, city, state, pincode }
// or { fullAddress }).
export const formatAddress = (address) => {
  if (!address) return '';
  if (address.fullAddress) return address.fullAddress;
  return [address.street, address.city, address.state, address.pincode]
    .map((part) => (part || '').trim())
    .filter(Boolean)
    .join(', ');
};
