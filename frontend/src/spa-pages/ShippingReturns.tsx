// @ts-nocheck
import { Helmet } from 'react-helmet-async';
import React from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { StaticPageSeo } from '../components/seo/Seo';
import RelatedPages from '../components/seo/RelatedPages';
import ExternalLink from '../components/seo/ExternalLink';
import {
  TruckIcon,
  ArrowPathIcon,
  ClockIcon,
  ShoppingBagIcon,
  CheckCircleIcon,
  ExclamationTriangleIcon,
} from '@heroicons/react/24/outline';

const Reveal = ({ children, delay = 0, className = '' }) => (
  <motion.div
    initial={{ opacity: 0, y: 24 }}
    whileInView={{ opacity: 1, y: 0 }}
    viewport={{ once: true, margin: '-40px' }}
    transition={{ duration: 0.55, delay, ease: [0.22, 1, 0.36, 1] }}
    className={className}
  >
    {children}
  </motion.div>
);

const ShippingReturns = () => {
  return (
    <>
    <StaticPageSeo path="/shipping-returns" />
    <div className="min-h-screen">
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
      <section className="bg-gradient-to-br from-secondary-900 via-primary-900 to-primary-900 text-white py-20">
        <div className="container-custom text-center">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
            <span className="inline-block text-xs font-bold tracking-widest uppercase text-primary-400 mb-4">Delivery & Returns</span>
            <h1 className="text-4xl md:text-5xl font-extrabold mb-4">Shipping & Returns</h1>
            <p className="text-white/60 max-w-xl mx-auto">
              How store delivery works on Buyntra, and what to do if something isn't right.
            </p>
          </motion.div>
        </div>
      </section>

      {/* Delivery Section */}
      <section className="py-20 bg-white">
        <div className="container-custom max-w-4xl">
          <Reveal className="text-center mb-14">
            <span className="text-xs font-bold tracking-widest uppercase text-primary-600">How It Works</span>
            <h2 className="text-3xl md:text-4xl font-extrabold mt-2 text-secondary-900">Store Delivery</h2>
            <p className="text-secondary-500 mt-3">Delivery on Buyntra is managed by each shop — not a central warehouse. Here's what that means for you.</p>
          </Reveal>

          <div className="grid md:grid-cols-3 gap-3 sm:gap-6 mb-12">
            {[
              { icon: ClockIcon, title: 'Local Delivery', desc: 'Delivery times depend on the shop and your distance from it.', gradient: 'from-primary-500 to-primary-600' },
              { icon: TruckIcon, title: 'Shop Manages Delivery', desc: 'Each shop sets their own delivery radius and fee. You\'ll see it clearly at checkout.', gradient: 'from-emerald-500 to-teal-600' },
              { icon: ShoppingBagIcon, title: 'Or Pick Up In-Store', desc: 'Many shops offer free in-store pickup. Choose it at checkout and collect when ready.', gradient: 'from-primary-500 to-pink-600' },
            ].map((item, i) => (
              <Reveal key={i} delay={i * 0.1}>
                <motion.div whileHover={{ y: -4 }} className="rounded-2xl p-4 sm:p-6 border border-secondary-100 shadow-sm hover:shadow-lg transition-all text-center">
                  <div className={`w-12 h-12 mx-auto mb-4 rounded-xl bg-gradient-to-br ${item.gradient} flex items-center justify-center`}>
                    <item.icon className="h-6 w-6 text-white" />
                  </div>
                  <h3 className="font-bold text-secondary-900 mb-2">{item.title}</h3>
                  <p className="text-sm text-secondary-500 leading-relaxed">{item.desc}</p>
                </motion.div>
              </Reveal>
            ))}
          </div>

          {/* Additional delivery notes */}
          <Reveal>
            <div className="bg-primary-50 border border-primary-100 rounded-2xl p-4 sm:p-6">
              <h3 className="font-bold text-primary-800 mb-3 flex items-center space-x-2">
                <ClockIcon className="h-5 w-5" /><span>Delivery Timelines</span>
              </h3>
              <ul className="space-y-2 text-sm text-primary-700">
                {[
                  'Grocery & Pharmacy: 20–45 minutes (within 3–5 km)',
                  'Electronics & Fashion: 1–3 hours or next-day delivery',
                  'Restaurant & Bakery: 20–40 minutes',
                  'Furniture & Hardware: Scheduled delivery (shop confirms date)',
                ].map((item, i) => (
                  <li key={i} className="flex items-start space-x-2"><CheckCircleIcon className="h-4 w-4 mt-0.5 shrink-0 text-primary-500" /><span>{item}</span></li>
                ))}
              </ul>
            </div>
          </Reveal>
        </div>
      </section>

      {/* Returns Section */}
      <section className="py-20 bg-secondary-50">
        <div className="container-custom max-w-4xl">
          <Reveal className="text-center mb-14">
            <span className="text-xs font-bold tracking-widest uppercase text-primary-600">No Hassle</span>
            <h2 className="text-3xl md:text-4xl font-extrabold mt-2 text-secondary-900">Returns & Refunds</h2>
          </Reveal>

          <div className="grid md:grid-cols-2 gap-4 sm:gap-8 mb-10">
            <Reveal delay={0.1}>
              <div className="bg-white rounded-2xl p-4 sm:p-6 border border-secondary-100 shadow-sm">
                <div className="flex items-center space-x-2 mb-4">
                  <ArrowPathIcon className="h-5 w-5 text-emerald-600" />
                  <h3 className="font-bold text-secondary-900">When Can I Return?</h3>
                </div>
                <ul className="space-y-2.5 text-sm text-secondary-600">
                  {[
                    'Item received is damaged or defective',
                    'Wrong item delivered',
                    'Item significantly different from listing',
                    'Order cancelled before shop acceptance',
                  ].map((item, i) => (
                    <li key={i} className="flex items-start space-x-2"><CheckCircleIcon className="h-4 w-4 text-emerald-500 mt-0.5 shrink-0" /><span>{item}</span></li>
                  ))}
                </ul>
              </div>
            </Reveal>
            <Reveal delay={0.15}>
              <div className="bg-white rounded-2xl p-4 sm:p-6 border border-secondary-100 shadow-sm">
                <div className="flex items-center space-x-2 mb-4">
                  <ExclamationTriangleIcon className="h-5 w-5 text-amber-500" />
                  <h3 className="font-bold text-secondary-900">Non-Returnable Items</h3>
                </div>
                <ul className="space-y-2.5 text-sm text-secondary-600">
                  {[
                    'Perishables (food, fresh produce)',
                    'Items damaged after delivery by customer',
                    'Digital or downloaded products',
                    'Personalised or custom-made items',
                  ].map((item, i) => (
                    <li key={i} className="flex items-start space-x-2"><span className="text-red-400 mt-0.5 shrink-0 font-bold">×</span><span>{item}</span></li>
                  ))}
                </ul>
              </div>
            </Reveal>
          </div>

          {/* Refund process */}
          <Reveal>
            <div className="bg-white rounded-2xl p-4 sm:p-6 border border-secondary-100 shadow-sm">
              <h3 className="font-bold text-secondary-900 mb-4">How to Raise a Return</h3>
              <div className="grid sm:grid-cols-3 gap-4">
                {[
                  { step: '1', title: 'Contact Support', desc: 'Email support@buyntra.in or WhatsApp us within 24 hours of receiving your order.' },
                  { step: '2', title: 'We Investigate', desc: 'Our team contacts the shop and reviews your case. Usually resolved within 24 hours.' },
                  { step: '3', title: 'Refund Processed', desc: 'Refunds are credited to your original payment method within 5–7 business days.' },
                ].map((s, i) => (
                  <div key={i} className="text-center">
                    <div className="w-8 h-8 rounded-full bg-primary-100 text-primary-700 text-sm font-bold flex items-center justify-center mx-auto mb-2">{s.step}</div>
                    <h4 className="font-semibold text-secondary-900 text-sm mb-1">{s.title}</h4>
                    <p className="text-xs text-secondary-500 leading-relaxed">{s.desc}</p>
                  </div>
                ))}
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* CTA */}
      <section className="py-14 bg-white">
        <div className="container-custom text-center max-w-xl mx-auto">
          <h3 className="text-2xl font-bold text-secondary-900 mb-3">Need help with an order?</h3>
          <p className="text-secondary-500 text-sm mb-6">Our support team responds within a few hours on business days.</p>
          <p className="text-secondary-500 text-xs mb-6 -mt-3">If a complaint is not resolved by us or the shop, you can also reach the government&rsquo;s <ExternalLink href="https://consumerhelpline.gov.in/public/">National Consumer Helpline</ExternalLink>.</p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Link to="/contact" className="btn-primary">Contact Support</Link>
            <a href="mailto:support@buyntra.in" className="btn-outline">Email Us</a>
          </div>
        </div>
      </section>
      <RelatedPages from="/shipping-returns" />
    </div>
    </>
  );
};

export default ShippingReturns;

