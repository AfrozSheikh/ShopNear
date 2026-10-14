import React from 'react';
import { Link } from 'react-router-dom';
import { FaHeart } from 'react-icons/fa6';
import { useAuth } from '../../context/AuthContext';

const Footer = () => {
  const currentYear = new Date().getFullYear();
  const { user, isAuthenticated } = useAuth();

  // Each destination appears once. Category shortcuts use the same filtered
  // URLs as the listing pages (their canonical drops the query string).
  const columns = [
    {
      title: 'Discover',
      links: [
        { label: 'Shops Near You', to: '/shops' },
        { label: 'Products Near You', to: '/products' },
        { label: 'Local Services', to: '/services' },
        { label: 'Browse by City', to: '/locations' },
        { label: 'Grocery & Daily Essentials', to: '/search?categoryGroup=essentials' },
        { label: 'Electronics & Mobile Shops', to: '/search?categoryGroup=electronics_mobile' },
        { label: 'Salon & Beauty Services', to: '/services?category=salon' },
        { label: 'Repair Services', to: '/services?category=repair' },
      ],
    },
    {
      title: 'Customer Help',
      links: [
        { label: 'My Orders', to: '/orders' },
        { label: 'Cart', to: '/cart' },
        { label: 'Shipping & Returns', to: '/shipping-returns' },
        { label: 'FAQs', to: '/faq' },
        { label: 'Contact Support', to: '/contact' },
      ],
    },
    {
      title: 'For Shop Owners',
      links: [
        { label: 'Sell on Buyntra', to: '/sell' },
        { label: 'Register Your Shop', to: '/register?role=shop_owner' },
        { label: 'Owner Login', to: '/login' },
        { label: 'Manage My Shops', to: '/dashboard/my-shops' },
      ],
    },
    {
      title: 'Company',
      links: [
        { label: 'About Us', to: '/about' },
        { label: 'Privacy Policy', to: '/privacy' },
        { label: 'Terms of Service', to: '/terms' },
      ],
    },
  ];

  const isCustomerOrGuest = !isAuthenticated || user?.role === 'customer';
  const CUSTOMER_ONLY_LINKS = ['/orders', '/cart'];

  const filteredColumns = columns
    .filter((col) => {
      if (isAuthenticated && user?.role === 'customer' && col.title === 'For Shop Owners') {
        return false;
      }
      return true;
    })
    .map((col) => ({
      ...col,
      links: col.links.filter((link) => isCustomerOrGuest || !CUSTOMER_ONLY_LINKS.includes(link.to)),
    }));

  // Add each profile's full https:// URL to show its icon. Icons without a
  // real URL stay hidden — a "#" link is a broken link for visitors and crawlers.
  const socials = [
    {
      name: 'Facebook',
      href: '',
      icon: (
        <svg className="h-5 w-5" fill="currentColor" viewBox="0 0 24 24">
          <path d="M22 12c0-5.523-4.477-10-10-10S2 6.477 2 12c0 4.991 3.657 9.128 8.438 9.878v-6.987h-2.54V12h2.54V9.797c0-2.506 1.492-3.89 3.777-3.89 1.094 0 2.238.195 2.238.195v2.46h-1.26c-1.243 0-1.63.771-1.63 1.562V12h2.773l-.443 2.89h-2.33v6.988C18.343 21.128 22 16.991 22 12z" />
        </svg>
      ),
    },
    {
      name: 'Instagram',
      href: '',
      icon: (
        <svg className="h-5 w-5" fill="currentColor" viewBox="0 0 24 24">
          <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838a6.162 6.162 0 100 12.324 6.162 6.162 0 000-12.324zM12 16a4 4 0 110-8 4 4 0 010 8zm6.406-11.845a1.44 1.44 0 100 2.881 1.44 1.44 0 000-2.881z" />
        </svg>
      ),
    },
    {
      name: 'Twitter / X',
      href: '',
      icon: (
        <svg className="h-5 w-5" fill="currentColor" viewBox="0 0 24 24">
          <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
        </svg>
      ),
    },
    {
      name: 'LinkedIn',
      href: '',
      icon: (
        <svg className="h-5 w-5" fill="currentColor" viewBox="0 0 24 24">
          <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 01-2.063-2.065 2.064 2.064 0 112.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
        </svg>
      ),
    },
  ];

  const activeSocials = socials.filter((s) => s.href.startsWith('https://'));

  return (
    <footer className="bg-secondary-900 text-white">
      {/* Main footer grid */}
      <div className="container-custom py-14">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-10">
          {/* Brand column */}
          <div className="lg:col-span-1">
            {/* Logo */}
            <Link to="/" className="inline-flex items-center gap-2.5 mb-4">
              <img src="/buyntra-logo-96.webp" alt="" width="44" height="44" className="h-11 w-11 object-contain" />
              <span className="text-xl font-extrabold text-white tracking-tight">Buyntra</span>
            </Link>

            <p className="text-secondary-400 text-sm leading-relaxed mb-5">
              Your neighbourhood, online. Discover nearby shops, check real-time stock, and order from the stores around you.
            </p>

            {/* Social icons */}
            {activeSocials.length > 0 && (
            <div className="flex items-center space-x-3">
              {activeSocials.map((s) => (
                <a
                  key={s.name}
                  href={s.href}
                  aria-label={s.name}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-9 h-9 rounded-xl bg-secondary-800 text-secondary-400 hover:bg-primary-600 hover:text-white flex items-center justify-center transition-all duration-200"
                >
                  {s.icon}
                </a>
              ))}
            </div>
            )}
          </div>

          {/* Link columns */}
          {filteredColumns.map((col) => (
            <div key={col.title}>
              <h4 className="text-sm font-bold text-white uppercase tracking-widest mb-4">{col.title}</h4>
              <ul className="space-y-2.5">
                {col.links.map((link) => (
                  <li key={link.label}>
                    <Link
                      to={link.to}
                      className="text-sm text-secondary-400 hover:text-white hover:translate-x-1 inline-block transition-all duration-200"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>

      {/* Bottom bar */}
      <div className="border-t border-secondary-800">
        <div className="container-custom py-5 flex flex-col md:flex-row items-center justify-between gap-4">
          <p className="text-secondary-500 text-sm flex items-center gap-1.5 flex-wrap">
            © {currentYear} Buyntra. All rights reserved. &nbsp;·&nbsp; Made with <FaHeart size={12} className="text-rose-400" /> for partner businesses
          </p>

          {/* Payment badges */}
          <div className="flex items-center space-x-3">
            <span className="text-xs text-secondary-500 mr-1">Safe payments via</span>
            {/* UPI */}
            <div className="px-2.5 py-1 rounded bg-secondary-800 border border-secondary-700">
              <span className="text-xs font-bold text-secondary-300">UPI</span>
            </div>
            {/* Razorpay */}
            <div className="px-2.5 py-1 rounded bg-secondary-800 border border-secondary-700">
              <span className="text-xs font-bold text-primary-400">Razorpay</span>
            </div>
            {/* Cards */}
            <div className="px-2.5 py-1 rounded bg-secondary-800 border border-secondary-700">
              <span className="text-xs font-bold text-secondary-300">Cards</span>
            </div>
            {/* COD */}
            <div className="px-2.5 py-1 rounded bg-secondary-800 border border-secondary-700">
              <span className="text-xs font-bold text-emerald-400">COD</span>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;