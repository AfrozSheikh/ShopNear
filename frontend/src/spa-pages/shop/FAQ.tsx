// @ts-nocheck
import React, { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import { ChevronDownIcon, MagnifyingGlassIcon } from '@heroicons/react/24/outline';
import { Link } from 'react-router-dom';
import { StaticPageSeo } from '../../components/seo/Seo';
import ExternalLink from '../../components/seo/ExternalLink';
import { faqsByCategory } from '../../content/faqs';
import { FaCircleQuestion, FaBagShopping, FaStore, FaCreditCard, FaTruck, FaLock } from 'react-icons/fa6';

const CATEGORIES = [
  { id: 'general', label: 'General', Icon: FaCircleQuestion },
  { id: 'customers', label: 'For Customers', Icon: FaBagShopping },
  { id: 'shop-owners', label: 'For Shop Owners', Icon: FaStore },
  { id: 'orders', label: 'Orders & Payments', Icon: FaCreditCard },
  { id: 'delivery', label: 'Delivery & Pickup', Icon: FaTruck },
  { id: 'account', label: 'Account', Icon: FaLock },
];

// Answers live in content/faqs.js (shared with the Contact page).
const ALL_FAQS = Object.fromEntries(CATEGORIES.map((cat) => [cat.id, faqsByCategory(cat.id)]));

// Every answer stays in the page while collapsed (so the page, and its FAQPage
// structured data, carry the full text); `inert` keeps a closed answer's links
// out of the tab order.
const FAQItem = ({ faq, id }) => {
  const [open, setOpen] = useState(false);
  const panelId = `faq-${id}`;
  return (
    <div className="border border-secondary-200 rounded-xl overflow-hidden">
      <button
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        aria-controls={panelId}
        className="w-full px-5 py-4 text-left flex justify-between items-center hover:bg-secondary-50 transition-colors"
      >
        <span className="font-semibold text-secondary-900 text-sm pr-4">{faq.q}</span>
        <motion.div animate={{ rotate: open ? 180 : 0 }} transition={{ duration: 0.2 }} className="shrink-0">
          <ChevronDownIcon className="h-5 w-5 text-secondary-400" />
        </motion.div>
      </button>
      <div
        id={panelId}
        inert={!open}
        className={`grid transition-[grid-template-rows] duration-200 ${open ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`}
      >
        <div className="overflow-hidden">
          <div className="px-5 py-4 bg-secondary-50 border-t border-secondary-200">
            <p className="text-sm text-secondary-600 leading-relaxed">{faq.a}</p>
            {faq.link && (
              <Link to={faq.link.to} className="mt-2 inline-flex items-center gap-1 text-sm font-semibold text-primary-600 hover:text-primary-700">
                {faq.link.label} <span aria-hidden="true">&rarr;</span>
              </Link>
            )}
            {faq.external && (
              <p className="mt-2 text-sm"><ExternalLink href={faq.external.href}>{faq.external.label}</ExternalLink></p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

const FAQ = () => {
  const [activeCategory, setActiveCategory] = useState('general');
  const [searchQuery, setSearchQuery] = useState('');

  const filteredFAQs = useMemo(() => {
    if (!searchQuery.trim()) return [];
    const q = searchQuery.toLowerCase();
    const allItems = Object.values(ALL_FAQS).flat();
    return allItems.filter((faq) => faq.q.toLowerCase().includes(q) || faq.a.toLowerCase().includes(q));
  }, [searchQuery]);

  const isSearching = searchQuery.trim().length > 0;

  return (
    <>
    <StaticPageSeo path="/faq" />
    <div className="min-h-screen">
      {/* ══ NAV BACK ══ */}
      <div className="bg-white border-b border-secondary-100">
        <div className="container-custom">
          <div className="flex items-center gap-3 py-3">
            <Link to="/" className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-sm font-medium text-secondary-600 hover:bg-secondary-100 transition-all">
              ← Home
            </Link>
            <Link to="/shops" className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-sm font-medium text-secondary-600 hover:bg-secondary-100 transition-all">
              Shops
            </Link>
            <Link to="/services" className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-sm font-medium text-secondary-600 hover:bg-secondary-100 hover:text-primary-600 transition-all">
              Services →
            </Link>
          </div>
        </div>
      </div>
      {/* Hero */}
      <section className="bg-gradient-to-br from-secondary-900 via-primary-900 to-primary-900 text-white py-20">
        <div className="container-custom text-center">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
            <span className="inline-block text-xs font-bold tracking-widest uppercase text-primary-400 mb-4">Help Centre</span>
            <h1 className="text-4xl md:text-5xl font-extrabold mb-4">Frequently Asked Questions</h1>
            <p className="text-white/60 max-w-xl mx-auto mb-5 sm:mb-8">Find quick answers to the most common questions about Buyntra.</p>

            {/* Search */}
            <div className="relative max-w-lg mx-auto">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search FAQs..."
                className="w-full px-5 py-3.5 pl-12 rounded-2xl bg-white/10 border border-white/20 text-white placeholder-white/40 focus:outline-none focus:ring-2 focus:ring-primary-400/50 focus:bg-white/15 transition-all"
              />
              <MagnifyingGlassIcon className="absolute left-4 top-3.5 h-5 w-5 text-white/40" />
              {searchQuery && (
                <button onClick={() => setSearchQuery('')} className="absolute right-4 top-3.5 text-white/40 hover:text-white text-sm">×</button>
              )}
            </div>
          </motion.div>
        </div>
      </section>

      {/* Content */}
      <section className="py-10 sm:py-16">
        <div className="container-custom">
          {/* Category pills */}
          {!isSearching && (
            <div className="flex flex-wrap gap-2 justify-center mb-10">
              {CATEGORIES.map((cat) => (
                <motion.button
                  key={cat.id}
                  onClick={() => setActiveCategory(cat.id)}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.96 }}
                  className={`flex items-center space-x-1.5 px-4 py-2 rounded-full text-sm font-semibold transition-all duration-200 ${
                    activeCategory === cat.id
                      ? 'bg-primary-600 text-white shadow-lg shadow-primary-500/30'
                      : 'bg-white text-secondary-600 border border-secondary-200 hover:border-primary-300 hover:text-primary-600'
                  }`}
                >
                  <cat.Icon size={14} />
                  <span>{cat.label}</span>
                </motion.button>
              ))}
            </div>
          )}

          {isSearching && (
            <p className="text-center text-secondary-500 text-sm mb-5 sm:mb-8">
              {filteredFAQs.length} result{filteredFAQs.length !== 1 ? 's' : ''} for <strong>"{searchQuery}"</strong>
            </p>
          )}

          {/* FAQ list */}
          <div className="max-w-3xl mx-auto space-y-3">
            {/* Every category is in the page; the tabs show one at a time. */}
            {isSearching ? (
              filteredFAQs.length > 0 ? (
                <div className="space-y-3">
                  {filteredFAQs.map((faq, i) => <FAQItem key={`search-${i}`} faq={faq} id={`search-${i}`} />)}
                </div>
              ) : (
                <div className="text-center py-10 sm:py-16 bg-secondary-50 rounded-2xl">
                  <div className="flex justify-center mb-4 text-secondary-300"><MagnifyingGlassIcon className="h-14 w-14" /></div>
                  <p className="text-secondary-600 font-semibold">No results found</p>
                  <p className="text-secondary-400 text-sm mt-1">Try different keywords or browse by category</p>
                </div>
              )
            ) : (
              CATEGORIES.map((cat) => (
                <div key={cat.id} hidden={cat.id !== activeCategory} className="space-y-3">
                  {ALL_FAQS[cat.id].map((faq, i) => <FAQItem key={`${cat.id}-${i}`} faq={faq} id={`${cat.id}-${i}`} />)}
                </div>
              ))
            )}
          </div>

          {/* CTA */}
          <div className="max-w-3xl mx-auto mt-10">
            <div className="bg-gradient-to-r from-primary-50 to-primary-50 border border-primary-100 rounded-2xl p-3.5 sm:p-5 sm:p-8 text-center">
              <div className="flex justify-center mb-3 text-secondary-400"><FaCircleQuestion size={36} /></div>
              <h3 className="text-xl font-bold text-secondary-900 mb-2">Still have questions?</h3>
              <p className="text-secondary-500 text-sm mb-5">Our team is reachable via WhatsApp, email, or the contact form.</p>
              <div className="flex flex-col sm:flex-row gap-3 justify-center">
                <Link to="/contact" className="btn-primary">Contact Support</Link>
                <a href="mailto:support@buyntra.in" className="btn-outline">Email Us</a>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
    </>
  );
};

export default FAQ;

