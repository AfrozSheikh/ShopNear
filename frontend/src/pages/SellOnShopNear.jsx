import React from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import {
  MapPinIcon,
  CubeIcon,
  ChartBarIcon,
  ShieldCheckIcon,
  CheckCircleIcon,
  ArrowRightIcon,
} from '@heroicons/react/24/outline';
import { StarIcon } from '@heroicons/react/24/solid';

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

const benefits = [
  { icon: MapPinIcon, title: 'Get Discovered Nearby', desc: 'Appear in local search results when customers nearby look for what you sell.', gradient: 'from-blue-500 to-indigo-600' },
  { icon: CubeIcon, title: 'Manage Inventory Online', desc: 'List products, update stock in real-time, and never lose a sale to "out of stock" surprises.', gradient: 'from-emerald-500 to-teal-600' },
  { icon: ChartBarIcon, title: 'Accept Online Orders', desc: 'Receive orders through the app. No website, no tech skills needed.', gradient: 'from-purple-500 to-pink-600' },
  { icon: ShieldCheckIcon, title: 'Verified Badge', desc: 'Get a "Verified Shop" badge that builds instant trust with new customers.', gradient: 'from-amber-500 to-orange-500' },
];

const steps = [
  { emoji: '📝', title: 'Register', desc: 'Sign up and fill in your shop details. Takes 5 minutes.' },
  { emoji: '✅', title: 'Get Verified', desc: 'We review your documents within 24–48 hours.' },
  { emoji: '📦', title: 'List Products', desc: 'Add your products with prices and photos using our simple dashboard.' },
  { emoji: '🚀', title: 'Start Selling', desc: 'Go live and start receiving orders from customers nearby.' },
];

const pricing = [
  { category: 'Grocery & Pharmacy', commission: '5%', note: 'Per successful order' },
  { category: 'Electronics & Hardware', commission: '8%', note: 'Per successful order' },
  { category: 'Fashion & Lifestyle', commission: '10%', note: 'Per successful order' },
  { category: 'Restaurant & Bakery', commission: '7%', note: 'Per successful order' },
];

const SellOnShopNear = () => {
  return (
    <div className="min-h-screen">
      {/* ── Hero ── */}
      <section className="relative bg-gradient-to-br from-secondary-900 via-primary-900 to-purple-900 text-white py-24 overflow-hidden">
        <div className="absolute inset-0 opacity-[0.04]" style={{ backgroundImage: 'radial-gradient(circle, white 1px, transparent 1px)', backgroundSize: '28px 28px' }} />
        <div className="absolute -top-20 left-[10%] w-80 h-80 bg-primary-500/10 rounded-full blur-3xl" />
        <div className="absolute -bottom-20 right-[10%] w-96 h-96 bg-purple-500/10 rounded-full blur-3xl" />

        <div className="container-custom relative z-10 text-center">
          <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }}>
            <span className="inline-block text-xs font-bold tracking-widest uppercase text-primary-400 mb-4">For Local Businesses</span>
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-extrabold mb-6 leading-tight">
              Put your shop on the map —
              <br />
              <span className="bg-gradient-to-r from-primary-300 via-purple-300 to-pink-300 bg-clip-text text-transparent">
                literally.
              </span>
            </h1>
            <p className="text-lg md:text-xl text-white/60 max-w-2xl mx-auto mb-10">
              Join 1,200+ local shops already on ShopNear. Get discovered online, manage your inventory, and accept orders — all in one place.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.96 }}>
                <Link
                  to="/register?role=shop_owner"
                  className="inline-flex items-center space-x-2 bg-white text-primary-700 px-8 py-4 rounded-xl font-bold text-lg shadow-2xl shadow-black/20 hover:shadow-white/20 transition-all duration-300"
                >
                  <span>Register for Free</span>
                  <ArrowRightIcon className="h-5 w-5" />
                </Link>
              </motion.div>
              <Link to="/contact" className="inline-block border-2 border-white/30 text-white px-8 py-4 rounded-xl font-bold text-lg hover:bg-white/10 transition-all duration-300">
                Talk to Us First
              </Link>
            </div>
            <p className="text-white/40 text-sm mt-5">No monthly fees · Commission only on orders · Cancel anytime</p>
          </motion.div>
        </div>
      </section>

      {/* ── Benefits ── */}
      <section className="py-20 bg-white">
        <div className="container-custom">
          <Reveal className="text-center mb-14">
            <span className="text-xs font-bold tracking-widest uppercase text-primary-600">Why ShopNear</span>
            <h2 className="text-3xl md:text-4xl font-extrabold mt-2 text-secondary-900">Everything your shop needs</h2>
          </Reveal>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {benefits.map((b, i) => (
              <Reveal key={i} delay={i * 0.1}>
                <motion.div whileHover={{ y: -5 }} className="rounded-2xl p-6 border border-secondary-100 shadow-sm hover:shadow-lg transition-all text-center">
                  <div className={`w-12 h-12 mx-auto mb-4 rounded-xl bg-gradient-to-br ${b.gradient} flex items-center justify-center`}>
                    <b.icon className="h-6 w-6 text-white" />
                  </div>
                  <h3 className="font-bold text-secondary-900 mb-2">{b.title}</h3>
                  <p className="text-sm text-secondary-500 leading-relaxed">{b.desc}</p>
                </motion.div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ── How it works ── */}
      <section className="py-20 bg-secondary-50">
        <div className="container-custom">
          <Reveal className="text-center mb-14">
            <span className="text-xs font-bold tracking-widest uppercase text-primary-600">Quick Start</span>
            <h2 className="text-3xl md:text-4xl font-extrabold mt-2 text-secondary-900">Up and running in 48 hours</h2>
          </Reveal>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6 max-w-4xl mx-auto">
            {steps.map((s, i) => (
              <Reveal key={i} delay={i * 0.1}>
                <div className="text-center">
                  <div className="w-14 h-14 rounded-2xl bg-white border border-secondary-200 shadow-sm flex items-center justify-center text-2xl mx-auto mb-3">{s.emoji}</div>
                  <div className="text-xs font-bold text-primary-600 mb-1">STEP {i + 1}</div>
                  <h3 className="font-bold text-secondary-900 mb-1">{s.title}</h3>
                  <p className="text-sm text-secondary-500">{s.desc}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ── Pricing ── */}
      <section className="py-20 bg-white">
        <div className="container-custom max-w-3xl">
          <Reveal className="text-center mb-10">
            <span className="text-xs font-bold tracking-widest uppercase text-primary-600">Transparent Pricing</span>
            <h2 className="text-3xl md:text-4xl font-extrabold mt-2 text-secondary-900">Pay only when you earn</h2>
            <p className="text-secondary-500 mt-3">No setup fees. No monthly subscription. Commission only on successful orders.</p>
          </Reveal>
          <Reveal delay={0.1}>
            <div className="rounded-2xl border border-secondary-200 overflow-hidden shadow-sm">
              <div className="bg-secondary-50 px-6 py-4 border-b border-secondary-200">
                <div className="grid grid-cols-3 text-xs font-bold text-secondary-400 uppercase tracking-wider">
                  <span>Category</span>
                  <span className="text-center">Commission</span>
                  <span className="text-right">Charged On</span>
                </div>
              </div>
              {pricing.map((row, i) => (
                <div key={i} className={`px-6 py-4 border-b border-secondary-100 last:border-0 grid grid-cols-3 items-center ${i % 2 === 0 ? 'bg-white' : 'bg-secondary-50/50'}`}>
                  <span className="text-sm font-medium text-secondary-900">{row.category}</span>
                  <span className="text-center text-lg font-extrabold text-primary-600">{row.commission}</span>
                  <span className="text-right text-xs text-secondary-400">{row.note}</span>
                </div>
              ))}
            </div>
            <p className="text-center text-xs text-secondary-400 mt-3">Rates may vary for high-volume sellers. <Link to="/contact" className="text-primary-600 underline">Contact us</Link> for custom pricing.</p>
          </Reveal>
        </div>
      </section>

      {/* ── Testimonial ── */}
      <section className="py-20 bg-gradient-to-r from-primary-50 to-purple-50">
        <div className="container-custom max-w-2xl text-center">
          <Reveal>
            <div className="bg-white rounded-2xl p-8 shadow-sm border border-secondary-100">
              <div className="flex justify-center space-x-1 mb-5">
                {[...Array(5)].map((_, i) => <StarIcon key={i} className="h-5 w-5 text-amber-400" />)}
              </div>
              <blockquote className="text-secondary-700 text-lg leading-relaxed mb-6">
                "Since listing on ShopNear, I get 15–20 new online orders a week — mostly from customers who never walked into my shop before. My monthly revenue has grown by 40%."
              </blockquote>
              <div className="flex items-center justify-center space-x-3">
                <div className="w-12 h-12 rounded-full bg-gradient-to-br from-emerald-400 to-teal-600 flex items-center justify-center text-white font-bold text-lg">R</div>
                <div className="text-left">
                  <p className="font-bold text-secondary-900">Ramesh Yadav</p>
                  <p className="text-sm text-secondary-500">Owner, Yadav Electronics · Bangalore</p>
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* ── Final CTA ── */}
      <section className="py-20 bg-gradient-to-br from-primary-600 via-primary-700 to-purple-800 text-white relative overflow-hidden">
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
          <div className="absolute -top-20 -left-20 w-60 h-60 bg-white/5 rounded-full blur-2xl" />
          <div className="absolute -bottom-20 -right-20 w-80 h-80 bg-white/5 rounded-full blur-2xl" />
        </div>
        <div className="container-custom text-center relative z-10 max-w-2xl">
          <Reveal>
            <h2 className="text-3xl md:text-4xl font-extrabold mb-4">Ready to grow your shop?</h2>
            <p className="opacity-80 mb-8">Join ShopNear for free. Your shop can be live in less than 48 hours.</p>
            <ul className="flex flex-wrap justify-center gap-4 text-sm mb-10 text-white/80">
              {['No setup fees', 'No monthly subscription', '24-48 hr onboarding', 'Dedicated support'].map((item, i) => (
                <li key={i} className="flex items-center space-x-1.5"><CheckCircleIcon className="h-4 w-4 text-emerald-400" /><span>{item}</span></li>
              ))}
            </ul>
            <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.96 }}>
              <Link to="/register?role=shop_owner" className="inline-block bg-white text-primary-700 px-10 py-4 rounded-xl font-bold text-lg shadow-2xl shadow-black/20 hover:shadow-white/20 transition-all duration-300">
                Register Your Shop — Free
              </Link>
            </motion.div>
          </Reveal>
        </div>
      </section>
    </div>
  );
};

export default SellOnShopNear;
