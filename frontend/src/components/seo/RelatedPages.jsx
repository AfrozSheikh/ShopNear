import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRightIcon } from '@heroicons/react/24/outline';

/**
 * Hand-picked "related help" links for the informational pages. Each page
 * points to the two or three pages a reader of it most likely needs next —
 * not every page, so the section stays short and useful.
 */
const PAGES = {
  '/faq': { to: '/faq', title: 'Frequently asked questions', text: 'Quick answers about ordering, bookings and selling on Buyntra.' },
  '/shipping-returns': { to: '/shipping-returns', title: 'Shipping & returns', text: 'How store delivery works and what to do if an order is not right.' },
  '/contact': { to: '/contact', title: 'Contact the Buyntra team', text: 'Get help with an order, a booking or your shop listing.' },
  '/sell': { to: '/sell', title: 'Sell on Buyntra', text: 'List your shop and reach customers in your area.' },
  '/about': { to: '/about', title: 'About Buyntra', text: 'Why we help neighbourhood stores get found online.' },
  '/privacy': { to: '/privacy', title: 'Privacy policy', text: 'What personal data we collect and how we protect it.' },
  '/terms': { to: '/terms', title: 'Terms of service', text: 'The rules for customers and shop owners using Buyntra.' },
  '/shops': { to: '/shops', title: 'Browse shops near you', text: 'Grocery, pharmacy, electronics, fashion and more, by distance.' },
  '/services': { to: '/services', title: 'Book local services', text: 'Salons, repairs, tailoring and home services nearby.' },
};

const RELATED = {
  '/faq': ['/shipping-returns', '/sell', '/contact'],
  '/shipping-returns': ['/faq', '/terms', '/contact'],
  '/sell': ['/faq', '/about', '/contact'],
  '/about': ['/shops', '/services', '/sell'],
  '/contact': ['/faq', '/shipping-returns', '/sell'],
};

/** @param {string} page  The current page's path, a key of RELATED. */
const RelatedPages = ({ page, heading = 'Related pages', className = '' }) => {
  const links = (RELATED[page] || []).map((path) => PAGES[path]).filter(Boolean);
  if (links.length === 0) return null;

  return (
    <section aria-labelledby="related-pages-heading" className={`container-custom py-10 ${className}`}>
      <h2 id="related-pages-heading" className="text-lg font-extrabold text-secondary-900 mb-4">{heading}</h2>
      <ul className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {links.map((link) => (
          <li key={link.to}>
            <Link
              to={link.to}
              className="group flex h-full flex-col rounded-xl border border-secondary-100 bg-white p-4 hover:border-primary-200 hover:shadow-sm transition-all"
            >
              <span className="flex items-center justify-between gap-2 font-semibold text-secondary-900 group-hover:text-primary-600">
                {link.title}
                <ArrowRightIcon className="h-4 w-4 shrink-0 text-secondary-300 group-hover:text-primary-500" aria-hidden="true" />
              </span>
              <span className="mt-1 text-sm text-secondary-500">{link.text}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
};

export default RelatedPages;
