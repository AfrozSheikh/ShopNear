import React, { useState, useRef } from 'react';
import { motion } from 'framer-motion';
import { ShieldCheckIcon, LockClosedIcon } from '@heroicons/react/24/outline';

const sections = [
  { id: 'info', title: '1. Information We Collect' },
  { id: 'use', title: '2. How We Use Your Information' },
  { id: 'sharing', title: '3. Sharing of Information' },
  { id: 'security', title: '4. Data Security' },
  { id: 'rights', title: '5. Your Rights' },
  { id: 'cookies', title: '6. Cookies' },
  { id: 'contact', title: '7. Contact Us' },
];

const highlights = [
  { icon: '🚫', text: 'We never sell your personal data to third parties.' },
  { icon: '🔒', text: 'Payments are processed by Razorpay — we never store card details.' },
  { icon: '👁️', text: 'You can request to view, update, or delete your data at any time.' },
];

const PrivacyPolicy = () => {
  const sectionRefs = useRef({});

  const scrollTo = (id) => {
    sectionRefs.current[id]?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="min-h-screen bg-secondary-50">
      {/* Hero */}
      <section className="bg-gradient-to-br from-secondary-900 via-primary-900 to-purple-900 text-white py-16">
        <div className="container-custom text-center">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
            <div className="inline-flex items-center space-x-2 px-4 py-2 rounded-full bg-white/10 border border-white/10 text-sm text-white/70 mb-4">
              <LockClosedIcon className="h-4 w-4" />
              <span>Last updated: March 2025</span>
            </div>
            <h1 className="text-4xl md:text-5xl font-extrabold mb-3">Privacy Policy</h1>
            <p className="text-white/60 max-w-xl mx-auto">We believe in complete transparency about how we handle your data.</p>
          </motion.div>
        </div>
      </section>

      <div className="container-custom py-12">
        {/* Key Highlights */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="bg-primary-50 border border-primary-200 rounded-2xl p-6 mb-10 max-w-4xl mx-auto"
        >
          <div className="flex items-center space-x-2 mb-4">
            <ShieldCheckIcon className="h-5 w-5 text-primary-600" />
            <h2 className="text-base font-bold text-primary-800">Key Points at a Glance</h2>
          </div>
          <ul className="space-y-2">
            {highlights.map((h, i) => (
              <li key={i} className="flex items-start space-x-3 text-sm text-primary-800">
                <span className="text-lg">{h.icon}</span>
                <span>{h.text}</span>
              </li>
            ))}
          </ul>
        </motion.div>

        <div className="flex flex-col lg:flex-row gap-8 max-w-5xl mx-auto">
          {/* Sticky TOC */}
          <aside className="lg:w-1/4 shrink-0">
            <div className="bg-white rounded-2xl border border-secondary-100 shadow-sm p-5 sticky top-32">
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
          <div className="flex-1 bg-white rounded-2xl border border-secondary-100 shadow-sm p-8 space-y-10">
            <section ref={(el) => (sectionRefs.current['info'] = el)} id="info">
              <h2 className="text-xl font-bold text-secondary-900 mb-3">1. Information We Collect</h2>
              <p className="text-secondary-600 text-sm leading-relaxed">We collect information you provide directly — such as when you create an account, register a shop, place an order, or contact us. This may include your name, email address, phone number, delivery address, and payment details (processed securely via Razorpay). We also collect usage data such as pages visited and search queries to improve our platform.</p>
            </section>

            <section ref={(el) => (sectionRefs.current['use'] = el)} id="use">
              <h2 className="text-xl font-bold text-secondary-900 mb-3">2. How We Use Your Information</h2>
              <ul className="list-none space-y-2 text-sm text-secondary-600">
                {['Provide and improve our platform', 'Process your orders and payments', 'Send order confirmations, updates, and support messages', 'Personalise your local shopping experience', 'Detect and prevent fraudulent activity'].map((item, i) => (
                  <li key={i} className="flex items-start space-x-2"><span className="text-primary-500 mt-0.5">→</span><span>{item}</span></li>
                ))}
              </ul>
            </section>

            <section ref={(el) => (sectionRefs.current['sharing'] = el)} id="sharing">
              <h2 className="text-xl font-bold text-secondary-900 mb-3">3. Sharing of Information</h2>
              <p className="text-secondary-600 text-sm leading-relaxed mb-3">We do not sell, rent, or trade your personal information. We may share limited data with:</p>
              <ul className="list-none space-y-2 text-sm text-secondary-600">
                {['Shop owners (only order details needed for fulfilment)', 'Razorpay (payment processing)', 'Law enforcement when legally required'].map((item, i) => (
                  <li key={i} className="flex items-start space-x-2"><span className="text-primary-500 mt-0.5">→</span><span>{item}</span></li>
                ))}
              </ul>
            </section>

            <section ref={(el) => (sectionRefs.current['security'] = el)} id="security">
              <h2 className="text-xl font-bold text-secondary-900 mb-3">4. Data Security</h2>
              <p className="text-secondary-600 text-sm leading-relaxed">We use industry-standard encryption (HTTPS/TLS) to protect data in transit. Payment information is handled entirely by Razorpay's PCI-compliant gateway. We never store raw card numbers. Passwords are hashed using bcrypt.</p>
            </section>

            <section ref={(el) => (sectionRefs.current['rights'] = el)} id="rights">
              <h2 className="text-xl font-bold text-secondary-900 mb-3">5. Your Rights</h2>
              <p className="text-secondary-600 text-sm leading-relaxed">You have the right to access, update, or request deletion of your personal data. You can update most data from your Profile settings. To request full account deletion, contact us at <a className="text-primary-600 underline" href="mailto:privacy@shopnear.com">privacy@shopnear.com</a>.</p>
            </section>

            <section ref={(el) => (sectionRefs.current['cookies'] = el)} id="cookies">
              <h2 className="text-xl font-bold text-secondary-900 mb-3">6. Cookies</h2>
              <p className="text-secondary-600 text-sm leading-relaxed">We use essential cookies to keep you logged in and remember your location preference. We do not use third-party tracking cookies or ad networks.</p>
            </section>

            <section ref={(el) => (sectionRefs.current['contact'] = el)} id="contact">
              <h2 className="text-xl font-bold text-secondary-900 mb-3">7. Contact Us</h2>
              <p className="text-secondary-600 text-sm leading-relaxed">
                Questions about this policy? Contact us at:<br />
                <a className="text-primary-600 underline" href="mailto:privacy@shopnear.com">privacy@shopnear.com</a>
              </p>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PrivacyPolicy;