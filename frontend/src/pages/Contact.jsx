import React, { useState, useRef } from 'react';
import { motion, AnimatePresence, useInView } from 'framer-motion';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import {
  EnvelopeIcon,
  PhoneIcon,
  ChatBubbleLeftEllipsisIcon,
  QuestionMarkCircleIcon,
  BuildingStorefrontIcon,
  ShoppingBagIcon,
  SparklesIcon,
  ChevronDownIcon,
  PaperAirplaneIcon,
  MapPinIcon,
} from '@heroicons/react/24/outline';
import { FaLightbulb, FaGlobe } from 'react-icons/fa6';

/* ── Scroll-reveal ── */
const Reveal = ({ children, delay = 0, className = '' }) => {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: '-60px' });
  return (
    <motion.div ref={ref} initial={{ opacity: 0, y: 40 }} animate={isInView ? { opacity: 1, y: 0 } : {}} transition={{ duration: 0.6, delay, ease: [0.22, 1, 0.36, 1] }} className={className}>
      {children}
    </motion.div>
  );
};

const TABS = [
  { id: 'general', label: 'General', icon: QuestionMarkCircleIcon },
  { id: 'orders', label: 'Order Support', icon: ShoppingBagIcon },
  { id: 'owners', label: 'Shop Owners', icon: BuildingStorefrontIcon },
];

const tabFAQs = {
  general: [
    { q: 'What is ShopNear?', a: 'ShopNear connects customers with offline shops. You can discover nearby stores, check real-time stock, and order online or visit in person.' },
    { q: 'Which cities is ShopNear available in?', a: 'Currently live in Bangalore, Mumbai, and Pune. More cities are actively being onboarded — check back soon!' },
    { q: 'Is ShopNear free for customers?', a: 'Yes, completely free. No platform fees for customers at all.' },
  ],
  orders: [
    { q: 'How do I track my order?', a: 'Go to My Orders from your profile. Each order shows real-time status updated by the shop.' },
    { q: 'Can I cancel an order?', a: 'Yes, before the shop accepts it. Once accepted, reach out to the shop owner directly through the contact details in your order.' },
    { q: 'How are refunds processed?', a: 'Refunds are triggered automatically if a shop rejects your order post-payment. For other cases, contact our support and we\'ll resolve it within 2 business days.' },
  ],
  owners: [
    { q: 'How do I register my shop?', a: 'Click "Sell on ShopNear" and fill in your shop details. Verification takes 24–48 hours.' },
    { q: 'What commission does ShopNear charge?', a: 'A transparent 5–10% commission only on successful orders. No monthly fees, no hidden charges.' },
    { q: 'Can I manage multiple shops?', a: 'Yes, one account can manage multiple shop listings through the Owner Dashboard.' },
  ],
};

/* ── FAQ Accordion Item ── */
const FAQItem = ({ faq, index }) => {
  const [open, setOpen] = useState(false);
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.05 }}
      className="bg-white rounded-xl border border-secondary-100 shadow-sm hover:shadow-md transition-all duration-300 overflow-hidden"
    >
      <button onClick={() => setOpen(!open)} className="w-full flex items-center justify-between p-5 text-left group">
        <h4 className="font-semibold text-secondary-900 group-hover:text-primary-600 transition-colors pr-4">{faq.q}</h4>
        <ChevronDownIcon className={`h-5 w-5 text-secondary-400 flex-shrink-0 transition-transform duration-300 ${open ? 'rotate-180 text-primary-500' : ''}`} />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
          >
            <p className="px-5 pb-5 text-sm text-secondary-500 leading-relaxed border-t border-secondary-50 pt-3">{faq.a}</p>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};

const Contact = () => {
  const [activeTab, setActiveTab] = useState('general');
  const [submitting, setSubmitting] = useState(false);
  const { register, handleSubmit, formState: { errors }, reset } = useForm();

  const onSubmit = async (data) => {
    try {
      setSubmitting(true);
      await new Promise(resolve => setTimeout(resolve, 1500));
      toast.success("Message sent! We'll get back to you soon.");
      reset();
    } catch {
      toast.error('Failed to send message. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen overflow-hidden">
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

      {/* ═══════════════════════════════════════════════════════════
           HERO
         ═══════════════════════════════════════════════════════════ */}
      <section className="relative min-h-[50vh] flex items-center hero-gradient overflow-hidden">
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute top-20 left-[10%] w-80 h-80 bg-primary-500/15 rounded-full blur-3xl animate-float" />
          <div className="absolute bottom-10 right-[12%] w-[24rem] h-[24rem] bg-primary-500/12 rounded-full blur-3xl animate-float-slow" />
          <div className="absolute top-1/4 right-[15%] w-48 h-48 bg-pink-500/10 rounded-full blur-2xl animate-float-delay" />
          <div className="absolute inset-0 opacity-[0.03]" style={{ backgroundImage: 'radial-gradient(circle, white 1px, transparent 1px)', backgroundSize: '32px 32px' }} />
        </div>

        <div className="container-custom relative z-10 text-center py-20">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}
            className="inline-flex items-center space-x-2 px-5 py-2.5 rounded-full bg-white/10 backdrop-blur-md border border-white/15 text-white/90 text-sm font-medium mb-8"
          >
            <SparklesIcon className="h-4 w-4 text-amber-400" />
            <span>Support</span>
          </motion.div>

          <motion.h1 initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}
            className="text-4xl md:text-5xl lg:text-6xl font-extrabold text-white mb-4 leading-tight"
          >
            We're a startup.{' '}
            <span className="bg-gradient-to-r from-primary-300 via-purple-300 to-pink-300 bg-clip-text text-transparent">
              We actually reply.
            </span>
          </motion.h1>

          <motion.p initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.6 }}
            className="text-lg text-white/55 max-w-xl mx-auto leading-relaxed"
          >
            Real people, real answers. Reach out and we'll get back to you — usually within a few hours.
          </motion.p>
        </div>

        <div className="absolute bottom-0 left-0 right-0 h-24 bg-gradient-to-t from-white to-transparent" />
      </section>

      {/* ═══════════════════════════════════════════════════════════
           QUICK CONTACT CARDS
         ═══════════════════════════════════════════════════════════ */}
      <section className="py-16 bg-white">
        <div className="container-custom">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 max-w-4xl mx-auto">
            {[
              {
                icon: ChatBubbleLeftEllipsisIcon,
                title: 'WhatsApp Us',
                desc: 'Fastest way to reach us',
                action: 'https://wa.me/919876543210',
                actionLabel: 'Chat on WhatsApp',
                gradient: 'from-green-400 to-emerald-500',
                hoverBorder: 'hover:border-emerald-200',
                hoverShadow: 'hover:shadow-emerald-100',
              },
              {
                icon: EnvelopeIcon,
                title: 'Email Support',
                desc: 'support@shopnear.com',
                action: 'mailto:support@shopnear.com',
                actionLabel: 'Send an Email',
                gradient: 'from-primary-400 to-primary-500',
                hoverBorder: 'hover:border-primary-200',
                hoverShadow: 'hover:shadow-blue-100',
              },
              {
                icon: PhoneIcon,
                title: 'Call Us',
                desc: '+91 98765 43210\nMon–Sat, 9am–6pm',
                action: 'tel:+919876543210',
                actionLabel: 'Call Now',
                gradient: 'from-primary-400 to-pink-500',
                hoverBorder: 'hover:border-primary-200',
                hoverShadow: 'hover:shadow-purple-100',
              },
            ].map((card, i) => (
              <Reveal key={i} delay={i * 0.1}>
                <motion.a
                  href={card.action}
                  target="_blank"
                  rel="noopener noreferrer"
                  whileHover={{ y: -6 }}
                  className={`block bg-white rounded-2xl p-7 border border-secondary-100 shadow-sm hover:shadow-xl ${card.hoverBorder} transition-all duration-300 text-center group`}
                >
                  <div className={`w-14 h-14 mx-auto mb-4 rounded-2xl bg-gradient-to-br ${card.gradient} flex items-center justify-center shadow-lg group-hover:scale-110 group-hover:rotate-3 transition-all duration-300`}>
                    <card.icon className="h-7 w-7 text-white" />
                  </div>
                  <h3 className="font-bold text-secondary-900 text-lg mb-1 group-hover:text-primary-600 transition-colors">{card.title}</h3>
                  <p className="text-sm text-secondary-500 whitespace-pre-line mb-4">{card.desc}</p>
                  <span className="inline-flex items-center space-x-1 text-sm font-semibold text-primary-600 group-hover:text-primary-700">
                    <span>{card.actionLabel}</span>
                    <span className="group-hover:translate-x-1 transition-transform">→</span>
                  </span>
                </motion.a>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════
           TABBED FAQ + CONTACT FORM
         ═══════════════════════════════════════════════════════════ */}
      <section className="py-20 bg-gradient-to-br from-secondary-50 via-primary-50/30 to-primary-50/30 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-96 h-96 bg-primary-500/5 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2" />
        <div className="container-custom relative z-10">
          <div className="grid lg:grid-cols-2 gap-12 max-w-6xl mx-auto">

            {/* FAQ Tabs */}
            <Reveal>
              <div>
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 text-amber-700 text-xs font-bold uppercase tracking-wider mb-3">
                  <FaLightbulb size={11} /> Quick Answers
                </span>
                <h2 className="text-2xl md:text-3xl font-extrabold text-secondary-900 mb-2">How can we help?</h2>
                <p className="text-secondary-500 text-sm mb-8">Pick a topic and find your answer instantly.</p>

                {/* Tab pills */}
                <div className="flex flex-wrap gap-2 mb-6">
                  {TABS.map((tab) => (
                    <button
                      key={tab.id}
                      onClick={() => setActiveTab(tab.id)}
                      className={`flex items-center space-x-1.5 px-5 py-2.5 rounded-full text-sm font-semibold transition-all duration-300 ${
                        activeTab === tab.id
                          ? 'bg-gradient-to-r from-primary-600 to-primary-600 text-white shadow-lg shadow-primary-500/30'
                          : 'bg-white text-secondary-600 border border-secondary-200 hover:border-primary-300 hover:text-primary-600 shadow-sm'
                      }`}
                    >
                      <tab.icon className="h-4 w-4" />
                      <span>{tab.label}</span>
                    </button>
                  ))}
                </div>

                {/* FAQ items */}
                <AnimatePresence mode="wait">
                  <motion.div
                    key={activeTab}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.25 }}
                    className="space-y-3"
                  >
                    {tabFAQs[activeTab].map((faq, i) => (
                      <FAQItem key={i} faq={faq} index={i} />
                    ))}
                    <div className="pt-3">
                      <Link to="/faq" className="inline-flex items-center space-x-1 text-sm font-semibold text-primary-600 hover:text-primary-700 group">
                        <span>View all FAQs</span>
                        <span className="group-hover:translate-x-1 transition-transform">→</span>
                      </Link>
                    </div>
                  </motion.div>
                </AnimatePresence>
              </div>
            </Reveal>

            {/* Contact Form */}
            <Reveal delay={0.15}>
              <motion.div className="bg-white rounded-2xl p-8 border border-secondary-100 shadow-sm hover:shadow-lg transition-shadow duration-300">
                <span className="inline-flex items-center px-3 py-1 rounded-full bg-primary-50 text-primary-700 text-xs font-bold uppercase tracking-wider mb-3">
                  <EnvelopeIcon className="h-3.5 w-3.5 mr-1" /> Get in Touch
                </span>
                <h2 className="text-2xl font-extrabold text-secondary-900 mb-1">Send us a message</h2>
                <p className="text-sm text-secondary-500 mb-8">We respond within 4–8 business hours.</p>

                <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
                  <div className="grid sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-secondary-700 mb-1.5">Your Name *</label>
                      <input
                        type="text"
                        {...register('name', { required: 'Name is required' })}
                        className={`input-field ${errors.name ? 'border-red-400 focus:ring-red-400' : ''}`}
                        placeholder="Rahul Sharma"
                      />
                      {errors.name && <p className="mt-1 text-xs text-red-600">{errors.name.message}</p>}
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-secondary-700 mb-1.5">Phone / Email *</label>
                      <input
                        type="text"
                        {...register('contact', { required: 'Contact is required' })}
                        className={`input-field ${errors.contact ? 'border-red-400 focus:ring-red-400' : ''}`}
                        placeholder="+91 or email"
                      />
                      {errors.contact && <p className="mt-1 text-xs text-red-600">{errors.contact.message}</p>}
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-secondary-700 mb-1.5">Topic *</label>
                    <select
                      {...register('subject', { required: 'Please select a topic' })}
                      className={`input-field ${errors.subject ? 'border-red-400' : ''}`}
                    >
                      <option value="">Select a topic</option>
                      <option value="order">Order / Delivery Issue</option>
                      <option value="shop">Shop Registration / Verification</option>
                      <option value="payment">Payment / Refund</option>
                      <option value="account">Account Help</option>
                      <option value="partnership">Partnership / Press</option>
                      <option value="other">Other</option>
                    </select>
                    {errors.subject && <p className="mt-1 text-xs text-red-600">{errors.subject.message}</p>}
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-secondary-700 mb-1.5">Message *</label>
                    <textarea
                      {...register('message', { required: 'Message is required', minLength: { value: 10, message: 'At least 10 characters' } })}
                      rows="4"
                      className={`input-field resize-none ${errors.message ? 'border-red-400' : ''}`}
                      placeholder="Describe your issue or question..."
                    />
                    {errors.message && <p className="mt-1 text-xs text-red-600">{errors.message.message}</p>}
                  </div>

                  <motion.button
                    type="submit"
                    disabled={submitting}
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    className="w-full py-3.5 px-6 bg-gradient-to-r from-primary-600 to-primary-600 text-white rounded-xl font-bold text-sm shadow-lg shadow-primary-500/25 hover:shadow-xl hover:shadow-primary-500/30 transition-all duration-300 flex items-center justify-center space-x-2 disabled:opacity-60 disabled:cursor-not-allowed"
                  >
                    {submitting ? (
                      <span className="flex items-center space-x-2">
                        <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/></svg>
                        <span>Sending...</span>
                      </span>
                    ) : (
                      <>
                        <PaperAirplaneIcon className="h-4 w-4" />
                        <span>Send Message</span>
                      </>
                    )}
                  </motion.button>
                </form>
              </motion.div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════
           REMOTE-FIRST TEAM
         ═══════════════════════════════════════════════════════════ */}
      <section className="py-16 bg-white">
        <div className="container-custom">
          <Reveal>
            <div className="max-w-3xl mx-auto bg-gradient-to-br from-primary-50 to-primary-50 rounded-2xl p-8 border border-primary-100 text-center">
              <div className="w-16 h-16 mx-auto mb-5 rounded-2xl bg-gradient-to-br from-primary-500 to-primary-600 flex items-center justify-center shadow-lg text-white">
                <FaGlobe size={28} />
              </div>
              <h3 className="text-xl font-extrabold text-secondary-900 mb-2">We're a remote-first team</h3>
              <p className="text-secondary-500 text-sm leading-relaxed mb-6">Our team works across India — Bangalore, Mumbai, Hyderabad. We don't have a single office, but we're always reachable.</p>
              <div className="flex flex-wrap justify-center gap-3">
                {['Bangalore', 'Mumbai', 'Hyderabad'].map((city, i) => (
                  <span key={i} className="inline-flex items-center space-x-1.5 px-4 py-2 rounded-full bg-white border border-secondary-100 text-sm font-medium text-secondary-600 shadow-sm">
                    <MapPinIcon className="h-3.5 w-3.5 text-primary-500" />
                    <span>{city}</span>
                  </span>
                ))}
              </div>
            </div>
          </Reveal>
        </div>
      </section>
    </div>
  );
};

export default Contact;