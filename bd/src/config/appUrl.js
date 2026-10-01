/**
 * The public base URL for links that leave the server — emails, notifications,
 * anything a customer or shop owner clicks from outside the app.
 *
 * This deliberately does NOT fall back to FRONTEND_URL. That variable is set to
 * http://localhost:5173 in the committed .env for local development, and every
 * email button was being built from it — so mail sent from the server carried
 * links to localhost, which are dead for everyone who receives them.
 *
 * Defaulting to production is the safe direction: the worst case is a developer
 * testing locally gets a link to the live site, rather than a real customer
 * getting a link to a machine they cannot reach. Set APP_PUBLIC_URL explicitly
 * to point these somewhere else.
 */
import dotenv from 'dotenv';

// Loaded here rather than relying on the importer, so a static import of this
// module cannot be evaluated before the env is read.
dotenv.config();

const raw = process.env.APP_PUBLIC_URL || 'https://buyntra.in';

export const APP_PUBLIC_URL = raw.trim().replace(/\/+$/, '');

// Joins a route onto the public base, tolerating a missing or doubled slash.
export const publicUrl = (path = '') => {
  if (!path) return APP_PUBLIC_URL;
  return `${APP_PUBLIC_URL}/${String(path).replace(/^\/+/, '')}`;
};

export default APP_PUBLIC_URL;
