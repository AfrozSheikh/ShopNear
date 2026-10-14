import React from 'react';
import { Link } from 'react-router-dom';

// The desktop footer is hidden below md, which left the help and company pages
// with no way in on phones. This is the short version: the pages people look
// for at the bottom of a site, nothing more.
const LINKS = [
  { label: 'Shops Near You', to: '/shops' },
  { label: 'Local Services', to: '/services' },
  { label: 'Browse by City', to: '/locations' },
  { label: 'FAQs', to: '/faq' },
  { label: 'Shipping & Returns', to: '/shipping-returns' },
  { label: 'Contact Support', to: '/contact' },
  { label: 'Sell on Buyntra', to: '/sell' },
  { label: 'About Us', to: '/about' },
  { label: 'Privacy Policy', to: '/privacy' },
  { label: 'Terms of Service', to: '/terms' },
];

const MobileFooter = ({ className = '' }) => (
  <footer className={`md:hidden bg-secondary-50 border-t border-secondary-100 ${className}`}>
    <nav aria-label="Footer" className="px-4 pt-6 pb-4">
      <ul className="grid grid-cols-2 gap-x-4 gap-y-2.5">
        {LINKS.map((link) => (
          <li key={link.to}>
            <Link to={link.to} className="text-sm text-secondary-600 hover:text-primary-600">
              {link.label}
            </Link>
          </li>
        ))}
      </ul>
      <p className="mt-5 text-xs text-secondary-400">© {new Date().getFullYear()} Buyntra. All rights reserved.</p>
    </nav>
  </footer>
);

export default MobileFooter;
