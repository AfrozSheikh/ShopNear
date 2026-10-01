// @ts-nocheck
import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronDownIcon, MagnifyingGlassIcon } from '@heroicons/react/24/outline';
import { Link } from 'react-router-dom';
import { StaticPageSeo } from '../../components/seo/Seo';
import ExternalLink from '../../components/seo/ExternalLink';
import { FaCircleQuestion, FaBagShopping, FaStore, FaCreditCard, FaTruck, FaLock } from 'react-icons/fa6';

const CATEGORIES = [
  { id: 'general', label: 'General', Icon: FaCircleQuestion },
  { id: 'customers', label: 'For Customers', Icon: FaBagShopping },
  { id: 'shop-owners', label: 'For Shop Owners', Icon: FaStore },
  { id: 'orders', label: 'Orders & Payments', Icon: FaCreditCard },
  { id: 'delivery', label: 'Delivery & Pickup', Icon: FaTruck },
  { id: 'account', label: 'Account', Icon: FaLock },
];

const ALL_FAQS = {
  general: [
    { q: 'What is Buyntra?', a: 'Buyntra connects customers with offline shops — so you can discover nearby stores, check real-time stock, and order online or visit in person.' },
    { q: 'Is Buyntra free for customers?', a: 'Completely free. No platform fees or subscriptions for customers.' },
    { q: 'Which cities is Buyntra live in?', a: 'Buyntra is available wherever partner shops have joined. Share your location to see shops near you.' },
    { q: 'How are shops verified?', a: 'We verify each shop\'s GST number, business type, and physical location before approval — usually within 24–48 hours.', link: { to: '/shops', label: 'Browse verified shops near you' } },
  ],
  customers: [
    { q: 'How do I find shops near me?', a: 'Enable location access and Buyntra shows all verified shops nearby. You can also search by pincode or city.', link: { to: '/shops', label: 'Browse shops near you' } },
    { q: 'Can I check stock before visiting?', a: 'Yes! Every product shows real-time inventory from the shop.', link: { to: '/products', label: 'See products in stock nearby' } },
    { q: 'Do I need an account to browse?', a: 'You can browse shops and products freely. An account is needed only to place orders.' },
    { q: 'Can I order from multiple shops?', a: 'Yes, but orders are placed per shop since each manages their own inventory and delivery.' },
  ],
  'shop-owners': [
    { q: 'How do I register my shop?', a: 'Click "Sell on Buyntra", fill your shop details, and upload documents. Verification takes 24–48 hours.', link: { to: '/sell', label: 'Sell on Buyntra' } },
    { q: 'What documents are required?', a: 'GST certificate, a valid ID proof, and shop photos.', external: { href: 'https://www.gst.gov.in/', label: 'Official GST portal' } },
    { q: 'What commission does Buyntra charge?', a: 'A transparent 5–10% commission only on successful orders. No monthly fees, ever.', link: { to: '/terms', label: 'Read the commission terms' } },
    { q: 'Can I have multiple shops?', a: 'Yes — one account can manage multiple shop listings.' },
  ],
  orders: [
    { q: 'How do I place an order?', a: 'Add items to cart, go to checkout, choose payment, and confirm. The shop gets notified instantly.' },
    { q: 'What payment methods are accepted?', a: 'UPI, credit/debit cards, net banking via Razorpay, and Cash on Delivery where available.' },
    { q: 'Can I cancel my order?', a: 'Yes, before the shop accepts it. After acceptance, contact the shop directly.' },
    { q: 'How do refunds work?', a: 'Automatic for shop-rejected orders. For other cases, our support resolves it within 2 business days.', link: { to: '/shipping-returns', label: 'Read the refunds policy' } },
  ],
  delivery: [
    { q: 'How does delivery work?', a: 'Delivery is managed by each shop within their radius. Delivery times depend on the shop and your distance.', link: { to: '/shipping-returns', label: 'Delivery and returns policy' } },
    { q: 'Can I pick up my order?', a: 'Yes! Many shops offer in-store pickup. Choose it at checkout.' },
    { q: 'What if my order is delayed?', a: 'Check order status in My Orders. For delays, contact the shop via the details in your order.' },
  ],
  account: [
    { q: 'How do I reset my password?', a: 'Click "Forgot Password" on the login page and follow the email link.', link: { to: '/forgot-password', label: 'Reset your password' } },
    { q: 'Is my payment info secure?', a: 'Yes. All payments go through Razorpay\'s PCI-compliant gateway. We never store card details.', external: { href: 'https://razorpay.com/security/', label: 'Razorpay security and compliance portal' } },
    { q: 'How do I delete my account?', a: 'Contact support@buyntra.in. Account deletion is permanent.', link: { to: '/contact', label: 'Contact Buyntra support' } },
  ],
};

const FAQItem = ({ faq, id }) => {
  const [open, setOpen] = useState(false);
  return (
    <div className="border border-secondary-200 rounded-xl overflow-hidden">
      <button
        onClick={() => setOpen(!open)}
        className="w-full px-5 py-4 text-left flex justify-between items-center hover:bg-secondary-50 transition-colors"
      >
        <span className="font-semibold text-secondary-900 text-sm pr-4">{faq.q}</span>
        <motion.div animate={{ rotate: open ? 180 : 0 }} transition={{ duration: 0.2 }} className="shrink-0">
          <ChevronDownIcon className="h-5 w-5 text-secondary-400" />
        </motion.div>
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="border-t border-secondary-200"
          >
            <div className="px-5 py-4 bg-secondary-50">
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
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

const FAQ = () => {
  const [activeCategory, setActiveCategory] = useState('general');
  const [searchQuery, setSearchQuery] = useState('');

  const filteredFAQs = useMemo(() => {
    if (!searchQuery.trim()) return ALL_FAQS[activeCategory] || [];
    const q = searchQuery.toLowerCase();
    const allItems = Object.values(ALL_FAQS).flat();
    return allItems.filter((faq) => faq.q.toLowerCase().includes(q) || faq.a.toLowerCase().includes(q));
  }, [searchQuery, activeCategory]);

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
            <AnimatePresence mode="wait">
              <motion.div
                key={isSearching ? 'search' : activeCategory}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
                className="space-y-3"
              >
                {filteredFAQs.length > 0 ? (
                  filteredFAQs.map((faq, i) => (
                    <FAQItem key={i} faq={faq} id={`${activeCategory}-${i}`} />
                  ))
                ) : (
                  <div className="text-center py-10 sm:py-16 bg-secondary-50 rounded-2xl">
                    <div className="flex justify-center mb-4 text-secondary-300"><MagnifyingGlassIcon className="h-14 w-14" /></div>
                    <p className="text-secondary-600 font-semibold">No results found</p>
                    <p className="text-secondary-400 text-sm mt-1">Try different keywords or browse by category</p>
                  </div>
                )}
              </motion.div>
            </AnimatePresence>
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

