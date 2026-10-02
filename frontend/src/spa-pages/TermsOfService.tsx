// @ts-nocheck
import { Helmet } from 'react-helmet-async';
import React, { useRef } from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { StaticPageSeo } from '../components/seo/Seo';
import RelatedPages from '../components/seo/RelatedPages';
import LastUpdated from '../components/content/LastUpdated';
import { ScaleIcon } from '@heroicons/react/24/outline';
import { FaHandshake, FaMoneyBill, FaArrowsRotate } from 'react-icons/fa6';

const sections = [
  { id: 'acceptance', title: '1. Acceptance of Terms' },
  { id: 'service', title: '2. Description of Service' },
  { id: 'accounts', title: '3. User Accounts' },
  { id: 'owners', title: '4. Shop Owner Terms' },
  { id: 'customers', title: '5. Customer Terms' },
  { id: 'payments', title: '6. Payments & Fees' },
  { id: 'cancellations', title: '7. Cancellations & Refunds' },
  { id: 'liability', title: '8. Limitation of Liability' },
  { id: 'changes', title: '9. Changes to Terms' },
  { id: 'contact', title: '10. Contact Information' },
];

const highlights = [
  { Icon: FaHandshake, text: 'Using Buyntra means you agree to these terms. We keep them honest and simple.' },
  { Icon: FaMoneyBill, text: 'Shop owners pay 5–10% commission only on successful orders. No monthly fees.' },
  { Icon: FaArrowsRotate, text: 'Customers can cancel before shop acceptance. Refunds are processed within 2 business days.' },
];

const TermsOfService = () => {
  const sectionRefs = useRef({});

  const scrollTo = (id) => {
    sectionRefs.current[id]?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <>
    <StaticPageSeo path="/terms" />
    <div className="min-h-screen bg-secondary-50">
      {/* ══ NAV BACK ══ */}
      <div className="bg-white border-b border-secondary-100">
        <div className="container-custom">
          <div className="flex items-center gap-3 py-3">
            <Link to="/" className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-sm font-medium text-secondary-600 hover:bg-secondary-100 transition-all">
              ← Home
            </Link>
            <Link to="/shops" className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-sm font-medium text-secondary-600 hover:bg-secondary-100 hover:text-primary-600 transition-all">
              Shops →
            </Link>
          </div>
        </div>
      </div>
      {/* Hero */}
      <section className="bg-gradient-to-br from-secondary-900 via-primary-900 to-primary-900 text-white py-10 sm:py-16">
        <div className="container-custom text-center">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
            <div className="inline-flex items-center space-x-2 px-4 py-2 rounded-full bg-white/10 border border-white/10 text-sm text-white/70 mb-4">
              <ScaleIcon className="h-4 w-4" />
              <span><LastUpdated path="/terms" /></span>
            </div>
            <h1 className="text-4xl md:text-5xl font-extrabold mb-3">Terms of Service</h1>
            <p className="text-white/60 max-w-xl mx-auto">Plain language terms for using the Buyntra platform — for customers and shop owners.</p>
          </motion.div>
        </div>
      </section>

      <div className="container-custom py-8 sm:py-12">
        {/* Key Highlights */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="bg-amber-50 border border-amber-200 rounded-2xl p-4 sm:p-6 mb-10 max-w-4xl mx-auto"
        >
          <div className="flex items-center space-x-2 mb-4">
            <ScaleIcon className="h-5 w-5 text-amber-600" />
            <h2 className="text-base font-bold text-amber-800">Key Points at a Glance</h2>
          </div>
          <ul className="space-y-2">
            {highlights.map((h, i) => (
              <li key={i} className="flex items-start space-x-3 text-sm text-amber-800">
                <h.Icon size={18} className="shrink-0 mt-0.5" />
                <span>{h.text}</span>
              </li>
            ))}
          </ul>
        </motion.div>

        <div className="flex flex-col lg:flex-row gap-4 sm:gap-8 max-w-5xl mx-auto">
          {/* Sticky TOC */}
          <aside className="lg:w-1/4 shrink-0">
            <div className="bg-white rounded-2xl border border-secondary-100 shadow-sm p-3.5 sm:p-5 sticky top-32">
              <h3 className="text-xs font-bold text-secondary-400 uppercase tracking-widest mb-3">Contents</h3>
              <ul className="space-y-1.5">
                {sections.map((s) => (
                  <li key={s.id}>
                    <button
                      onClick={() => scrollTo(s.id)}
                      className="text-sm text-secondary-600 hover:text-primary-600 hover:font-medium text-left w-full transition-colors"
                    >
                      {s.title}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          </aside>

          {/* Content */}
          <div className="flex-1 bg-white rounded-2xl border border-secondary-100 shadow-sm p-3.5 sm:p-5 sm:p-8 space-y-10">
            <section ref={(el) => (sectionRefs.current['acceptance'] = el)} id="acceptance">
              <h2 className="text-xl font-bold text-secondary-900 mb-3">1. Acceptance of Terms</h2>
              <p className="text-secondary-600 text-sm leading-relaxed">By accessing or using Buyntra, you agree to be bound by these Terms of Service. If you do not agree, please do not use our platform. These terms apply to all users — customers, shop owners, and visitors.</p>
            </section>

            <section ref={(el) => (sectionRefs.current['service'] = el)} id="service">
              <h2 className="text-xl font-bold text-secondary-900 mb-3">2. Description of Service</h2>
              <p className="text-secondary-600 text-sm leading-relaxed">Buyntra is a commerce platform that connects customers with offline shops. We enable product discovery, real-time inventory checking, and order placement. Buyntra is a marketplace — we are not a seller or manufacturer of products.</p>
            </section>

            <section ref={(el) => (sectionRefs.current['accounts'] = el)} id="accounts">
              <h2 className="text-xl font-bold text-secondary-900 mb-3">3. User Accounts</h2>
              <p className="text-secondary-600 text-sm leading-relaxed">You are responsible for maintaining the confidentiality of your account credentials. Notify us immediately of any unauthorised use. One person may not maintain multiple accounts.</p>
            </section>

            <section ref={(el) => (sectionRefs.current['owners'] = el)} id="owners">
              <h2 className="text-xl font-bold text-secondary-900 mb-3">4. Shop Owner Terms</h2>
              <p className="text-secondary-600 text-sm leading-relaxed mb-2">As a shop owner on Buyntra, you agree to:</p>
              <ul className="list-none space-y-2 text-sm text-secondary-600">
                {['Provide accurate shop, product, and inventory information', 'Maintain up-to-date stock levels to avoid customer disappointment', 'Fulfil accepted orders within the stated timeframe', 'Pay the applicable commission (5–10%) on successful orders', 'Comply with all applicable Indian laws and regulations'].map((item, i) => (
                  <li key={i} className="flex items-start space-x-2"><span className="text-primary-500 mt-0.5">→</span><span>{item}</span></li>
                ))}
              </ul>
            </section>

            <section ref={(el) => (sectionRefs.current['customers'] = el)} id="customers">
              <h2 className="text-xl font-bold text-secondary-900 mb-3">5. Customer Terms</h2>
              <ul className="list-none space-y-2 text-sm text-secondary-600">
                {['Provide accurate delivery information when placing orders', 'Pay for orders in full at the time of checkout', 'Not misuse the platform, submit false reviews, or engage in fraud'].map((item, i) => (
                  <li key={i} className="flex items-start space-x-2"><span className="text-primary-500 mt-0.5">→</span><span>{item}</span></li>
                ))}
              </ul>
            </section>

            <section ref={(el) => (sectionRefs.current['payments'] = el)} id="payments">
              <h2 className="text-xl font-bold text-secondary-900 mb-3">6. Payments & Fees</h2>
              <p className="text-secondary-600 text-sm leading-relaxed">Payments are processed via Razorpay. Shop owners are charged a commission of 5–10% per successful order depending on category and volume. There are no monthly subscriptions or listing fees. Customers pay the price shown at checkout — no hidden charges.</p>
            </section>

            <section ref={(el) => (sectionRefs.current['cancellations'] = el)} id="cancellations">
              <h2 className="text-xl font-bold text-secondary-900 mb-3">7. Cancellations & Refunds</h2>
              <p className="text-secondary-600 text-sm leading-relaxed">Customers can cancel orders before the shop accepts. If a shop rejects an accepted order, refunds are automatically initiated and typically settle within 5–7 business days. For other refund requests, contact our support team at <a className="text-primary-600 underline" href="mailto:support@buyntra.in">support@buyntra.in</a>.</p>
            </section>

            <section ref={(el) => (sectionRefs.current['liability'] = el)} id="liability">
              <h2 className="text-xl font-bold text-secondary-900 mb-3">8. Limitation of Liability</h2>
              <p className="text-secondary-600 text-sm leading-relaxed">Buyntra is not liable for indirect, incidental, or consequential damages. Our total liability is limited to the amount paid for the specific order giving rise to the claim. Quality and fulfilment responsibility rests with the respective shop.</p>
            </section>

            <section ref={(el) => (sectionRefs.current['changes'] = el)} id="changes">
              <h2 className="text-xl font-bold text-secondary-900 mb-3">9. Changes to Terms</h2>
              <p className="text-secondary-600 text-sm leading-relaxed">We may update these terms as the platform evolves. We will notify registered users via email for material changes. Continued use after changes constitutes acceptance.</p>
            </section>

            <section ref={(el) => (sectionRefs.current['contact'] = el)} id="contact">
              <h2 className="text-xl font-bold text-secondary-900 mb-3">10. Contact Information</h2>
              <p className="text-secondary-600 text-sm leading-relaxed">
                For legal or terms-related queries:<br />
                <a className="text-primary-600 underline" href="mailto:legal@buyntra.in">legal@buyntra.in</a>
              </p>
            </section>
          </div>
        </div>
      </div>
      <RelatedPages from="/terms" />
    </div>
    </>
  );
};

export default TermsOfService;

