import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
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
} from '@heroicons/react/24/outline';

const TABS = [
  { id: 'general', label: 'General', icon: QuestionMarkCircleIcon, emoji: '❓' },
  { id: 'orders', label: 'Order Support', icon: ShoppingBagIcon, emoji: '📦' },
  { id: 'owners', label: 'Shop Owners', icon: BuildingStorefrontIcon, emoji: '🏪' },
];

const tabFAQs = {
  general: [
    { q: 'What is ShopNear?', a: 'ShopNear connects customers with local offline shops. You can discover nearby stores, check real-time stock, and order online or visit in person.' },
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
    <div className="min-h-screen">
      {/* ── Hero ── */}
      <section className="relative bg-gradient-to-br from-secondary-900 via-primary-900 to-purple-900 text-white py-20 overflow-hidden">
        <div className="absolute inset-0 opacity-[0.04]" style={{ backgroundImage: 'radial-gradient(circle, white 1px, transparent 1px)', backgroundSize: '28px 28px' }} />
        <div className="container-custom relative z-10 text-center">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
            <span className="inline-block text-xs font-bold tracking-widest uppercase text-primary-400 mb-4">Support</span>
            <h1 className="text-4xl md:text-5xl font-extrabold mb-4">We're a startup. We actually reply.</h1>
            <p className="text-lg text-white/60 max-w-xl mx-auto">
              Real people, real answers. Reach out and we'll get back to you — usually within a few hours.
            </p>
          </motion.div>
        </div>
      </section>

      {/* ── Quick Contact Cards ── */}
      <section className="py-12 bg-white">
        <div className="container-custom">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 max-w-4xl mx-auto">
            {[
              {
                icon: ChatBubbleLeftEllipsisIcon,
                title: 'WhatsApp Us',
                desc: 'Fastest way to reach us',
                action: 'https://wa.me/919876543210',
                actionLabel: 'Chat on WhatsApp →',
                gradient: 'from-green-400 to-emerald-500',
                color: 'text-emerald-600',
              },
              {
                icon: EnvelopeIcon,
                title: 'Email Support',
                desc: 'support@shopnear.com',
                action: 'mailto:support@shopnear.com',
                actionLabel: 'Send an Email →',
                gradient: 'from-blue-400 to-indigo-500',
                color: 'text-blue-600',
              },
              {
                icon: PhoneIcon,
                title: 'Call Us',
                desc: '+91 98765 43210\nMon–Sat, 9am–6pm',
                action: 'tel:+919876543210',
                actionLabel: 'Call Now →',
                gradient: 'from-purple-400 to-pink-500',
                color: 'text-purple-600',
              },
            ].map((card, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.1 }}
                whileHover={{ y: -4 }}
                className="bg-white rounded-2xl p-6 border border-secondary-100 shadow-sm hover:shadow-lg transition-all duration-300 text-center"
              >
                <div className={`w-12 h-12 mx-auto mb-3 rounded-xl bg-gradient-to-br ${card.gradient} flex items-center justify-center`}>
                  <card.icon className="h-6 w-6 text-white" />
                </div>
                <h3 className="font-bold text-secondary-900 mb-1">{card.title}</h3>
                <p className="text-sm text-secondary-500 whitespace-pre-line mb-3">{card.desc}</p>
                <a href={card.action} target="_blank" rel="noopener noreferrer" className={`text-sm font-semibold ${card.color} hover:underline`}>
                  {card.actionLabel}
                </a>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Tabbed Support + Form ── */}
      <section className="py-16 bg-secondary-50">
        <div className="container-custom">
          <div className="grid lg:grid-cols-2 gap-12">
            {/* FAQ Tabs */}
            <div>
              <h2 className="text-2xl font-bold text-secondary-900 mb-2">How can we help?</h2>
              <p className="text-secondary-500 text-sm mb-6">Pick a topic and find your answer instantly.</p>

              {/* Tab pills */}
              <div className="flex space-x-2 mb-6 flex-wrap gap-2">
                {TABS.map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`flex items-center space-x-1.5 px-4 py-2 rounded-full text-sm font-semibold transition-all duration-200 ${
                      activeTab === tab.id
                        ? 'bg-primary-600 text-white shadow-lg shadow-primary-500/30'
                        : 'bg-white text-secondary-600 border border-secondary-200 hover:border-primary-300 hover:text-primary-600'
                    }`}
                  >
                    <span>{tab.emoji}</span>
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
                  transition={{ duration: 0.2 }}
                  className="space-y-3"
                >
                  {tabFAQs[activeTab].map((faq, i) => (
                    <div key={i} className="bg-white rounded-xl p-5 border border-secondary-100 shadow-sm">
                      <h4 className="font-semibold text-secondary-900 mb-1.5">{faq.q}</h4>
                      <p className="text-sm text-secondary-500 leading-relaxed">{faq.a}</p>
                    </div>
                  ))}
                  <div className="pt-2">
                    <Link to="/faq" className="text-sm font-semibold text-primary-600 hover:text-primary-700">
                      View all FAQs →
                    </Link>
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>

            {/* Contact Form */}
            <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="bg-white rounded-2xl p-8 border border-secondary-100 shadow-sm">
              <h2 className="text-2xl font-bold text-secondary-900 mb-1">Send us a message</h2>
              <p className="text-sm text-secondary-500 mb-6">We respond within 4–8 business hours.</p>
              <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-secondary-700 mb-1.5">Your Name *</label>
                    <input
                      type="text"
                      {...register('name', { required: 'Name is required' })}
                      className={`input-field ${errors.name ? 'border-red-400' : ''}`}
                      placeholder="Rahul Sharma"
                    />
                    {errors.name && <p className="mt-1 text-xs text-red-600">{errors.name.message}</p>}
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-secondary-700 mb-1.5">Phone / Email *</label>
                    <input
                      type="text"
                      {...register('contact', { required: 'Contact is required' })}
                      className={`input-field ${errors.contact ? 'border-red-400' : ''}`}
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

                <button type="submit" disabled={submitting} className="btn-primary w-full">
                  {submitting ? (
                    <span className="flex items-center justify-center space-x-2">
                      <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/></svg>
                      <span>Sending...</span>
                    </span>
                  ) : 'Send Message'}
                </button>
              </form>
            </motion.div>
          </div>
        </div>
      </section>

      {/* ── Remote-first note ── */}
      <section className="py-12 bg-white">
        <div className="container-custom text-center max-w-2xl mx-auto">
          <div className="text-4xl mb-3">🌍</div>
          <h3 className="text-xl font-bold text-secondary-900 mb-2">We're a remote-first team</h3>
          <p className="text-secondary-500 text-sm">Our team works across India — Bangalore, Mumbai, Hyderabad. We don't have a single office, but we're always reachable.</p>
        </div>
      </section>
    </div>
  );
};

export default Contact;