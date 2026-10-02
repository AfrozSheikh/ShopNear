// @ts-nocheck
import { Helmet } from 'react-helmet-async';
import React, { useState, useRef, useEffect } from 'react';
import { motion, useInView } from 'framer-motion';
import { Link } from 'react-router-dom';
import { StaticPageSeo } from '../components/seo/Seo';
import RelatedPages from '../components/seo/RelatedPages';
import LastUpdated from '../components/content/LastUpdated';
import ExternalLink from '../components/seo/ExternalLink';
import {
  ShieldCheckIcon,
  LockClosedIcon,
  SparklesIcon,
  EnvelopeIcon,
  EyeIcon,
  ServerStackIcon,
  UserCircleIcon,
  GlobeAltIcon,
  ChatBubbleLeftEllipsisIcon,
} from '@heroicons/react/24/outline';
import { FaBan, FaLock, FaEye } from 'react-icons/fa6';

/* ── Scroll-reveal ── */
const Reveal = ({ children, delay = 0, className = '' }) => {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: '-60px' });
  return (
    <motion.div ref={ref} initial={{ opacity: 0, y: 30 }} animate={isInView ? { opacity: 1, y: 0 } : {}} transition={{ duration: 0.6, delay, ease: [0.22, 1, 0.36, 1] }} className={className}>
      {children}
    </motion.div>
  );
};

const sections = [
  { id: 'info', title: '1. Information We Collect', icon: UserCircleIcon },
  { id: 'use', title: '2. How We Use Your Information', icon: ServerStackIcon },
  { id: 'sharing', title: '3. Sharing of Information', icon: EyeIcon },
  { id: 'security', title: '4. Data Security', icon: LockClosedIcon },
  { id: 'rights', title: '5. Your Rights', icon: ShieldCheckIcon },
  { id: 'cookies', title: '6. Cookies', icon: GlobeAltIcon },
  { id: 'contact', title: '7. Contact Us', icon: ChatBubbleLeftEllipsisIcon },
];

const highlights = [
  { Icon: FaBan, text: 'We never sell your personal data to third parties.', gradient: 'from-red-500 to-rose-600' },
  { Icon: FaLock, text: 'Payments are processed by Razorpay — we never store card details.', gradient: 'from-primary-500 to-primary-600' },
  { Icon: FaEye, text: 'You can request to view, update, or delete your data at any time.', gradient: 'from-emerald-500 to-teal-600' },
];

const PrivacyPolicy = () => {
  const sectionRefs = useRef({});
  const [activeSection, setActiveSection] = useState('info');

  // Scroll-spy for TOC
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setActiveSection(entry.target.id);
          }
        });
      },
      { rootMargin: '-100px 0px -60% 0px', threshold: 0 }
    );
    Object.values(sectionRefs.current).forEach((el) => {
      if (el) observer.observe(el);
    });
    return () => observer.disconnect();
  }, []);

  const scrollTo = (id) => {
    sectionRefs.current[id]?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <>
    <StaticPageSeo path="/privacy" />
    <div className="min-h-screen overflow-hidden">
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

      <section className="relative hero-gradient overflow-hidden py-20">
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute top-10 left-[10%] w-72 h-72 bg-primary-500/15 rounded-full blur-3xl animate-float" />
          <div className="absolute bottom-10 right-[15%] w-80 h-80 bg-primary-500/12 rounded-full blur-3xl animate-float-slow" />
          <div className="absolute inset-0 opacity-[0.03]" style={{ backgroundImage: 'radial-gradient(circle, white 1px, transparent 1px)', backgroundSize: '32px 32px' }} />
        </div>

        <div className="container-custom relative z-10 text-center">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}
            className="inline-flex items-center space-x-2 px-5 py-2.5 rounded-full bg-white/10 backdrop-blur-md border border-white/15 text-white/90 text-sm font-medium mb-6"
          >
            <LockClosedIcon className="h-4 w-4 text-emerald-400" />
            <span><LastUpdated path="/privacy" /></span>
          </motion.div>

          <motion.h1 initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}
            className="text-4xl md:text-5xl font-extrabold text-white mb-4"
          >
            Privacy Policy
          </motion.h1>

          <motion.p initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.6 }}
            className="text-white/55 max-w-xl mx-auto text-lg leading-relaxed"
          >
            We believe in complete transparency about how we handle your data.
          </motion.p>
        </div>
      </section>

      <div className="container-custom py-8 sm:py-12">
        {/* ── Key Highlights ── */}
        <Reveal>
          <div className="bg-gradient-to-r from-primary-50 to-primary-50 border border-primary-200/50 rounded-2xl p-3.5 sm:p-5 sm:p-8 mb-12 max-w-4xl mx-auto">
            <div className="flex items-center space-x-2 mb-6">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary-500 to-primary-600 flex items-center justify-center shadow-lg">
                <ShieldCheckIcon className="h-5 w-5 text-white" />
              </div>
              <h2 className="text-lg font-extrabold text-secondary-900">Key Points at a Glance</h2>
            </div>
            <div className="grid sm:grid-cols-3 gap-4">
              {highlights.map((h, i) => (
                <motion.div key={i} whileHover={{ y: -3 }}
                  className="bg-white rounded-xl p-3.5 sm:p-5 border border-secondary-100 shadow-sm hover:shadow-md transition-all duration-300 text-center"
                >
                  <div className={`w-12 h-12 mx-auto mb-3 rounded-xl bg-gradient-to-br ${h.gradient} flex items-center justify-center text-white shadow-md`}>
                    <h.Icon size={20} />
                  </div>
                  <p className="text-sm text-secondary-700 font-medium leading-relaxed">{h.text}</p>
                </motion.div>
              ))}
            </div>
          </div>
        </Reveal>

        <div className="flex flex-col lg:flex-row gap-4 sm:gap-8 max-w-5xl mx-auto">
          {/* ── Sticky TOC with Scroll-Spy ── */}
          <aside className="lg:w-1/4 shrink-0">
            <div className="bg-white rounded-2xl border border-secondary-100 shadow-sm p-4 sm:p-6 sticky top-32">
              <h3 className="text-xs font-bold text-secondary-400 uppercase tracking-widest mb-4">Contents</h3>
              <ul className="space-y-1">
                {sections.map((s) => (
                  <li key={s.id}>
                    <button
                      onClick={() => scrollTo(s.id)}
                      className={`flex items-center space-x-2 text-sm text-left w-full px-3 py-2 rounded-lg transition-all duration-200 ${
                        activeSection === s.id
                          ? 'bg-primary-50 text-primary-700 font-semibold'
                          : 'text-secondary-500 hover:text-primary-600 hover:bg-secondary-50'
                      }`}
                    >
                      <s.icon className={`h-3.5 w-3.5 flex-shrink-0 ${activeSection === s.id ? 'text-primary-500' : 'text-secondary-400'}`} />
                      <span className="truncate">{s.title}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          </aside>

          {/* ── Content ── */}
          <div className="flex-1 bg-white rounded-2xl border border-secondary-100 shadow-sm p-3.5 sm:p-5 sm:p-8 md:p-10 space-y-12">
            <Reveal>
              <section ref={(el) => (sectionRefs.current['info'] = el)} id="info">
                <h2 className="text-xl font-extrabold text-secondary-900 mb-4 flex items-center space-x-2">
                  <UserCircleIcon className="h-5 w-5 text-primary-500" />
                  <span>1. Information We Collect</span>
                </h2>
                <p className="text-secondary-600 text-sm leading-relaxed">We collect information you provide directly — such as when you create an account, register a shop, place an order, or contact us. This may include your name, email address, phone number, delivery address, and payment details (processed securely via Razorpay). We also collect usage data such as pages visited and search queries to improve our platform.</p>
              </section>
            </Reveal>

            <Reveal>
              <section ref={(el) => (sectionRefs.current['use'] = el)} id="use">
                <h2 className="text-xl font-extrabold text-secondary-900 mb-4 flex items-center space-x-2">
                  <ServerStackIcon className="h-5 w-5 text-primary-500" />
                  <span>2. How We Use Your Information</span>
                </h2>
                <ul className="list-none space-y-3 text-sm text-secondary-600">
                  {['Provide and improve our platform', 'Process your orders and payments', 'Send order confirmations, updates, and support messages', 'Personalise your local shopping experience', 'Detect and prevent fraudulent activity'].map((item, i) => (
                    <li key={i} className="flex items-start space-x-3">
                      <span className="flex-shrink-0 w-5 h-5 mt-0.5 rounded-full bg-primary-50 flex items-center justify-center text-primary-500 text-xs">→</span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </section>
            </Reveal>

            <Reveal>
              <section ref={(el) => (sectionRefs.current['sharing'] = el)} id="sharing">
                <h2 className="text-xl font-extrabold text-secondary-900 mb-4 flex items-center space-x-2">
                  <EyeIcon className="h-5 w-5 text-primary-500" />
                  <span>3. Sharing of Information</span>
                </h2>
                <p className="text-secondary-600 text-sm leading-relaxed mb-4">We do not sell, rent, or trade your personal information. We may share limited data with:</p>
                <ul className="list-none space-y-3 text-sm text-secondary-600">
                  {['Shop owners (only order details needed for fulfilment)', 'Razorpay (payment processing)', 'Law enforcement when legally required'].map((item, i) => (
                    <li key={i} className="flex items-start space-x-3">
                      <span className="flex-shrink-0 w-5 h-5 mt-0.5 rounded-full bg-primary-50 flex items-center justify-center text-primary-500 text-xs">→</span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </section>
            </Reveal>

            <Reveal>
              <section ref={(el) => (sectionRefs.current['security'] = el)} id="security">
                <h2 className="text-xl font-extrabold text-secondary-900 mb-4 flex items-center space-x-2">
                  <LockClosedIcon className="h-5 w-5 text-primary-500" />
                  <span>4. Data Security</span>
                </h2>
                <p className="text-secondary-600 text-sm leading-relaxed">We use industry-standard encryption (HTTPS/TLS) to protect data in transit. Payment information is handled entirely by Razorpay's PCI-compliant gateway (see the <ExternalLink href="https://razorpay.com/security/">Razorpay security and compliance portal</ExternalLink>). We never store raw card numbers. Passwords are hashed using bcrypt.</p>
              </section>
            </Reveal>

            <Reveal>
              <section ref={(el) => (sectionRefs.current['rights'] = el)} id="rights">
                <h2 className="text-xl font-extrabold text-secondary-900 mb-4 flex items-center space-x-2">
                  <ShieldCheckIcon className="h-5 w-5 text-primary-500" />
                  <span>5. Your Rights</span>
                </h2>
                <p className="text-secondary-600 text-sm leading-relaxed">You have the right to access, update, or request deletion of your personal data. You can update most data from your Profile settings. To request full account deletion, contact us at <a className="text-primary-600 hover:text-primary-700 underline font-medium" href="mailto:privacy@buyntra.in">privacy@buyntra.in</a>.</p>
              </section>
            </Reveal>

            <Reveal>
              <section ref={(el) => (sectionRefs.current['cookies'] = el)} id="cookies">
                <h2 className="text-xl font-extrabold text-secondary-900 mb-4 flex items-center space-x-2">
                  <GlobeAltIcon className="h-5 w-5 text-primary-500" />
                  <span>6. Cookies</span>
                </h2>
                <p className="text-secondary-600 text-sm leading-relaxed">We use essential cookies to keep you logged in and remember your location preference. We do not use third-party tracking cookies or ad networks. To understand how people find Buyntra (for example from a search engine or a Reddit discussion), we count visits by source and landing page as anonymous daily totals, using your browser&rsquo;s local storage. These counts do not include your IP address and are not linked to your account, and browsers with Do Not Track or Global Privacy Control turned on are not counted.</p>
              </section>
            </Reveal>

            <Reveal>
              <section ref={(el) => (sectionRefs.current['contact'] = el)} id="contact">
                <h2 className="text-xl font-extrabold text-secondary-900 mb-4 flex items-center space-x-2">
                  <ChatBubbleLeftEllipsisIcon className="h-5 w-5 text-primary-500" />
                  <span>7. Contact Us</span>
                </h2>
                <p className="text-secondary-600 text-sm leading-relaxed mb-4">
                  Questions about this policy? Contact us at:
                </p>
                <a href="mailto:privacy@buyntra.in"
                  className="inline-flex items-center space-x-2 px-5 py-3 rounded-xl bg-gradient-to-r from-primary-50 to-primary-50 border border-primary-100 text-primary-700 font-semibold text-sm hover:shadow-md transition-all duration-300"
                >
                  <EnvelopeIcon className="h-4 w-4" />
                  <span>privacy@buyntra.in</span>
                </a>
              </section>
            </Reveal>
          </div>
        </div>

        {/* ── Trust CTA ── */}
        <Reveal>
          <div className="max-w-4xl mx-auto mt-12 bg-gradient-to-r from-primary-600 to-primary-600 rounded-2xl p-3.5 sm:p-5 sm:p-8 text-center text-white relative overflow-hidden">
            <div className="absolute inset-0 pointer-events-none">
              <div className="absolute -top-10 -left-10 w-40 h-40 bg-white/5 rounded-full blur-2xl" />
              <div className="absolute -bottom-10 -right-10 w-52 h-52 bg-white/5 rounded-full blur-2xl" />
            </div>
            <div className="relative z-10">
              <h3 className="text-xl font-extrabold mb-2">Have questions about your data?</h3>
              <p className="text-white/70 text-sm mb-6 max-w-md mx-auto">We're committed to protecting your privacy. Reach out anytime and we'll respond within 24 hours.</p>
              <motion.div whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.96 }}>
                <Link to="/contact" className="inline-flex items-center space-x-2 bg-white text-primary-700 px-7 py-3.5 rounded-xl font-bold shadow-xl hover:shadow-2xl transition-all duration-300">
                  <EnvelopeIcon className="h-4 w-4" />
                  <span>Contact Our Privacy Team</span>
                </Link>
              </motion.div>
            </div>
          </div>
        </Reveal>
      </div>
      <RelatedPages from="/privacy" />
    </div>
    </>
  );
};

export default PrivacyPolicy;

