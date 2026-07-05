// @ts-nocheck
import { Helmet } from 'react-helmet-async';
import React, { useRef } from 'react';
import { motion, useInView } from 'framer-motion';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  MapPinIcon,
  CubeIcon,
  ChartBarIcon,
  ShieldCheckIcon,
  CheckCircleIcon,
  ArrowRightIcon,
  SparklesIcon,
  RocketLaunchIcon,
  CurrencyRupeeIcon,
  BoltIcon,
  UserGroupIcon,
  BuildingStorefrontIcon,
} from '@heroicons/react/24/outline';
import { StarIcon } from '@heroicons/react/24/solid';
import { FaClipboardList, FaCircleCheck, FaBoxOpen, FaRocket } from 'react-icons/fa6';

/* ── Scroll-reveal ── */
const Reveal = ({ children, delay = 0, direction = 'up', className = '' }) => {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: '-60px' });
  const dirs = { up: [40, 0], down: [-40, 0], left: [0, -40], right: [0, 40] };
  const [y, x] = dirs[direction] || [40, 0];
  return (
    <motion.div ref={ref} initial={{ opacity: 0, y, x }} animate={isInView ? { opacity: 1, y: 0, x: 0 } : {}} transition={{ duration: 0.6, delay, ease: [0.22, 1, 0.36, 1] }} className={className}>
      {children}
    </motion.div>
  );
};

const benefits = [
  { icon: MapPinIcon, title: 'Get Discovered Nearby', desc: 'Appear in search results when customers nearby look for what you sell.', gradient: 'from-primary-500 to-primary-600' },
  { icon: CubeIcon, title: 'Manage Inventory Online', desc: 'List products, update stock in real-time, and never lose a sale to "out of stock" surprises.', gradient: 'from-emerald-500 to-teal-600' },
  { icon: ChartBarIcon, title: 'Accept Online Orders', desc: 'Receive orders through the app. No website, no tech skills needed.', gradient: 'from-primary-500 to-pink-600' },
  { icon: ShieldCheckIcon, title: 'Verified Badge', desc: 'Get a "Verified Shop" badge that builds instant trust with new customers.', gradient: 'from-amber-500 to-orange-500' },
];

const steps = [
  { Icon: FaClipboardList, title: 'Register', desc: 'Sign up and fill in your shop details. Takes 5 minutes.', gradient: 'from-primary-500 to-primary-600' },
  { Icon: FaCircleCheck, title: 'Get Verified', desc: 'We review your documents within 24–48 hours.', gradient: 'from-primary-500 to-pink-600' },
  { Icon: FaBoxOpen, title: 'List Products', desc: 'Add your products with prices and photos using our simple dashboard.', gradient: 'from-emerald-500 to-teal-600' },
  { Icon: FaRocket, title: 'Start Selling', desc: 'Go live and start receiving orders from customers nearby.', gradient: 'from-amber-500 to-orange-500' },
];

const pricing = [
  { category: 'Grocery & Pharmacy', commission: '5%', note: 'Per successful order', popular: false },
  { category: 'Restaurant & Bakery', commission: '7%', note: 'Per successful order', popular: true },
  { category: 'Electronics & Hardware', commission: '8%', note: 'Per successful order', popular: false },
  { category: 'Fashion & Lifestyle', commission: '10%', note: 'Per successful order', popular: false },
];

const testimonials = [
  { name: 'Ramesh Yadav', shop: 'Yadav Electronics · Bangalore', quote: 'Since listing on ShopNear, I get 15–20 new online orders a week — mostly from customers who never walked into my shop before. My monthly revenue has grown by 40%.', avatar: 'from-emerald-400 to-teal-600' },
  { name: 'Sunita Devi', shop: 'Sunita Fashion Store · Mumbai', quote: 'The inventory management is a game-changer. I update stock from my phone and customers can see what\'s available instantly. No more phone calls!', avatar: 'from-pink-400 to-rose-600' },
  { name: 'Mohan Lal', shop: 'Fresh Corner Grocery · Pune', quote: 'I was skeptical at first, but ShopNear brought me 30% more revenue in 2 months. The onboarding was so easy my son helped me set it up in one evening.', avatar: 'from-primary-400 to-primary-600' },
];

const SellOnShopNear = () => {
  const { user } = useAuth();
  return (
    <div className="min-h-screen overflow-hidden">
      <Helmet>
        <title>Sell on ShopNear — Open Digital Shop & Sell Online</title>
        <meta name="description" content="Open your digital store on ShopNear. Grow your local sales, display inventory in real-time, accept online orders, and build trust with verified badges." />
      </Helmet>
      <Helmet>
        <title>Sell on ShopNear — Open Digital Shop & Sell Online</title>
        <meta name="description" content="Open your digital store on ShopNear. Grow your local sales, display inventory in real-time, accept online orders, and build trust with verified badges." />
      </Helmet>
      <Helmet>
        <title>Sell on ShopNear — Open Digital Shop & Sell Online</title>
        <meta name="description" content="Open your digital store on ShopNear. Grow your local sales, display inventory in real-time, accept online orders, and build trust with verified badges." />
      </Helmet>

      {/* ═══════════════════════════════════════════════════════════
           HERO
         ═══════════════════════════════════════════════════════════ */}
      <section className="relative min-h-[75vh] flex items-center hero-gradient overflow-hidden">
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute top-20 left-[8%] w-80 h-80 bg-primary-500/15 rounded-full blur-3xl animate-float" />
          <div className="absolute bottom-24 right-[12%] w-[28rem] h-[28rem] bg-primary-500/12 rounded-full blur-3xl animate-float-slow" />
          <div className="absolute top-1/3 right-[8%] w-56 h-56 bg-pink-500/10 rounded-full blur-2xl animate-float-delay" />
          <div className="absolute bottom-1/3 left-[25%] w-36 h-36 bg-amber-400/8 rounded-full blur-2xl animate-float" />
          <div className="absolute inset-0 opacity-[0.03]" style={{ backgroundImage: 'radial-gradient(circle, white 1px, transparent 1px)', backgroundSize: '32px 32px' }} />
        </div>

        <div className="container-custom relative z-10 text-center py-20">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}
            className="inline-flex items-center space-x-2 px-5 py-2.5 rounded-full bg-white/10 backdrop-blur-md border border-white/15 text-white/90 text-sm font-medium mb-8"
          >
            <BuildingStorefrontIcon className="h-4 w-4 text-amber-400" />
            <span>For Partner Businesses</span>
            <span className="inline-block w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          </motion.div>

          <motion.h1 initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}
            className="text-4xl md:text-5xl lg:text-6xl font-extrabold text-white leading-tight mb-6"
          >
            Put your shop on the map —
            <br />
            <span className="bg-gradient-to-r from-primary-300 via-purple-300 to-pink-300 bg-clip-text text-transparent">
              literally.
            </span>
          </motion.h1>

          <motion.p initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.6 }}
            className="text-lg md:text-xl text-white/55 max-w-2xl mx-auto mb-10 leading-relaxed"
          >
            Join 1,200+ partner shops already on ShopNear. Get discovered online, manage your inventory, and accept orders — all in one place.
          </motion.p>

          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.8 }}
            className="flex flex-col sm:flex-row gap-4 justify-center"
          >
            <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.96 }}>
              <Link
                to={user?.role === 'shop_owner' ? '/dashboard/my-shops' : '/register?role=shop_owner'}
                className="inline-flex items-center space-x-2 bg-white text-primary-700 px-8 py-4 rounded-xl font-bold text-lg shadow-2xl shadow-black/20 hover:shadow-white/20 transition-all duration-300"
              >
                <span>{user?.role === 'shop_owner' ? 'Go to My Shops' : 'Register for Free'}</span>
                <ArrowRightIcon className="h-5 w-5" />
              </Link>
            </motion.div>
            <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.96 }}>
              <Link to="/contact" className="inline-flex items-center space-x-2 border-2 border-white/30 text-white px-8 py-4 rounded-xl font-bold text-lg hover:bg-white/10 transition-all duration-300">
                <span>Talk to Us First</span>
              </Link>
            </motion.div>
          </motion.div>

          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.1 }}
            className="flex flex-wrap justify-center gap-6 mt-10"
          >
            {[
              { icon: CurrencyRupeeIcon, text: 'No monthly fees' },
              { icon: BoltIcon, text: '24-48 hr onboarding' },
              { icon: CheckCircleIcon, text: 'Cancel anytime' },
            ].map((item, i) => (
              <span key={i} className="flex items-center space-x-1.5 text-white/50 text-sm">
                <item.icon className="h-4 w-4 text-emerald-400" />
                <span>{item.text}</span>
              </span>
            ))}
          </motion.div>
        </div>

        <div className="absolute bottom-0 left-0 right-0 h-32 bg-gradient-to-t from-white to-transparent" />
      </section>

      {/* ═══════════════════════════════════════════════════════════
           BENEFITS
         ═══════════════════════════════════════════════════════════ */}
      <section className="py-24 bg-white">
        <div className="container-custom">
          <Reveal className="text-center mb-14">
            <span className="inline-flex items-center px-3 py-1 rounded-full bg-primary-50 text-primary-600 text-xs font-bold uppercase tracking-wider mb-3">
              <SparklesIcon className="h-3.5 w-3.5 mr-1" /> Why ShopNear
            </span>
            <h2 className="text-3xl md:text-4xl font-extrabold text-secondary-900">Everything your shop needs</h2>
            <p className="text-secondary-500 mt-2 max-w-lg mx-auto">All the tools to bring your shop online and grow your customer base.</p>
          </Reveal>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {benefits.map((b, i) => (
              <Reveal key={i} delay={i * 0.1}>
                <motion.div whileHover={{ y: -8 }}
                  className="bg-white rounded-2xl p-7 border border-secondary-100 shadow-sm hover:shadow-2xl transition-all duration-300 text-center group h-full"
                >
                  <div className={`w-14 h-14 mx-auto mb-5 rounded-2xl bg-gradient-to-br ${b.gradient} flex items-center justify-center shadow-lg group-hover:scale-110 group-hover:rotate-3 transition-all duration-300`}>
                    <b.icon className="h-7 w-7 text-white" />
                  </div>
                  <h3 className="font-bold text-lg text-secondary-900 mb-2 group-hover:text-primary-600 transition-colors">{b.title}</h3>
                  <p className="text-sm text-secondary-500 leading-relaxed">{b.desc}</p>
                </motion.div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════
           HOW IT WORKS — STEP FLOW
         ═══════════════════════════════════════════════════════════ */}
      <section className="py-24 bg-gradient-to-br from-secondary-50 via-primary-50/30 to-primary-50/30 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-96 h-96 bg-primary-500/5 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2" />
        <div className="container-custom relative z-10">
          <Reveal className="text-center mb-16">
            <span className="inline-flex items-center px-3 py-1 rounded-full bg-primary-50 text-primary-700 text-xs font-bold uppercase tracking-wider mb-3">
              <RocketLaunchIcon className="h-3.5 w-3.5 mr-1" /> Quick Start
            </span>
            <h2 className="text-3xl md:text-4xl font-extrabold text-secondary-900">Up and running in 48 hours</h2>
            <p className="text-secondary-500 mt-2 max-w-lg mx-auto">Four simple steps to take your shop digital.</p>
          </Reveal>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-8 max-w-5xl mx-auto relative">
            {/* Connector line (desktop) */}
            <div className="hidden lg:block absolute top-20 left-[15%] right-[15%] h-0.5 bg-gradient-to-r from-primary-200 via-purple-200 via-emerald-200 to-amber-200" />

            {steps.map((s, i) => (
              <Reveal key={i} delay={i * 0.12}>
                <motion.div whileHover={{ y: -8 }} className="relative text-center bg-white rounded-2xl p-8 border border-secondary-100 shadow-sm hover:shadow-xl transition-all duration-300">
                  <div className={`absolute -top-4 left-1/2 -translate-x-1/2 px-4 py-1 rounded-full bg-gradient-to-r ${s.gradient} text-white text-xs font-extrabold shadow-lg`}>
                    STEP {i + 1}
                  </div>
                  <div className="flex items-center justify-center mb-4 mt-3"><s.Icon size={32} className="text-secondary-500" /></div>
                  <h3 className="font-bold text-lg text-secondary-900 mb-2">{s.title}</h3>
                  <p className="text-sm text-secondary-500 leading-relaxed">{s.desc}</p>
                </motion.div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════
           PRICING
         ═══════════════════════════════════════════════════════════ */}
      <section className="py-24 bg-white">
        <div className="container-custom max-w-3xl">
          <Reveal className="text-center mb-12">
            <span className="inline-flex items-center px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 text-xs font-bold uppercase tracking-wider mb-3">
              <CurrencyRupeeIcon className="h-3.5 w-3.5 mr-1" /> Transparent Pricing
            </span>
            <h2 className="text-3xl md:text-4xl font-extrabold text-secondary-900">Pay only when you earn</h2>
            <p className="text-secondary-500 mt-2">No setup fees. No monthly subscription. Commission only on successful orders.</p>
          </Reveal>

          <Reveal delay={0.1}>
            <div className="rounded-2xl border border-secondary-200 overflow-hidden shadow-sm hover:shadow-lg transition-shadow duration-300">
              <div className="bg-gradient-to-r from-primary-600 to-primary-600 px-6 py-4">
                <div className="grid grid-cols-3 text-xs font-bold text-white/80 uppercase tracking-wider">
                  <span>Category</span>
                  <span className="text-center">Commission</span>
                  <span className="text-right">Charged On</span>
                </div>
              </div>
              {pricing.map((row, i) => (
                <div key={i} className={`px-6 py-5 border-b border-secondary-100 last:border-0 grid grid-cols-3 items-center transition-colors duration-200 hover:bg-primary-50/50 ${row.popular ? 'bg-primary-50/30' : i % 2 === 0 ? 'bg-white' : 'bg-secondary-50/50'}`}>
                  <span className="text-sm font-medium text-secondary-900 flex items-center space-x-2">
                    <span>{row.category}</span>
                    {row.popular && (
                      <span className="px-2 py-0.5 rounded-full bg-primary-100 text-primary-700 text-[10px] font-bold uppercase">Popular</span>
                    )}
                  </span>
                  <span className="text-center text-xl font-extrabold text-primary-600">{row.commission}</span>
                  <span className="text-right text-xs text-secondary-400">{row.note}</span>
                </div>
              ))}
            </div>
            <p className="text-center text-xs text-secondary-400 mt-4">
              Rates may vary for high-volume sellers.{' '}
              <Link to="/contact" className="text-primary-600 hover:text-primary-700 underline font-medium">Contact us</Link> for custom pricing.
            </p>
          </Reveal>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════
           TESTIMONIALS
         ═══════════════════════════════════════════════════════════ */}
      <section className="py-24 bg-gradient-to-br from-secondary-50 via-primary-50/30 to-primary-50/30 relative overflow-hidden">
        <div className="absolute bottom-0 left-0 w-80 h-80 bg-primary-500/5 rounded-full blur-3xl translate-y-1/2 -translate-x-1/2" />
        <div className="container-custom relative z-10">
          <Reveal className="text-center mb-14">
            <span className="inline-flex items-center px-3 py-1 rounded-full bg-amber-50 text-amber-700 text-xs font-bold uppercase tracking-wider mb-3">
              ⭐ Success Stories
            </span>
            <h2 className="text-3xl md:text-4xl font-extrabold text-secondary-900">Loved by shop owners</h2>
            <p className="text-secondary-500 mt-2">Real stories from real businesses growing with ShopNear.</p>
          </Reveal>

          <div className="grid md:grid-cols-3 gap-6 max-w-5xl mx-auto">
            {testimonials.map((t, i) => (
              <Reveal key={i} delay={i * 0.12}>
                <motion.div whileHover={{ y: -6 }}
                  className="bg-white rounded-2xl p-7 border border-secondary-100 shadow-sm hover:shadow-xl transition-all duration-300 h-full flex flex-col"
                >
                  <div className="flex items-center space-x-1 mb-5">
                    {[...Array(5)].map((_, j) => <StarIcon key={j} className="h-4 w-4 text-amber-400" />)}
                  </div>
                  <blockquote className="text-secondary-600 text-sm leading-relaxed flex-1 mb-6">"{t.quote}"</blockquote>
                  <div className="flex items-center space-x-3 pt-5 border-t border-secondary-100">
                    <div className={`w-11 h-11 rounded-full bg-gradient-to-br ${t.avatar} flex items-center justify-center text-white font-bold text-sm shadow-md ring-2 ring-white`}>
                      {t.name.charAt(0)}
                    </div>
                    <div>
                      <p className="font-bold text-secondary-900 text-sm">{t.name}</p>
                      <p className="text-xs text-secondary-500">{t.shop}</p>
                    </div>
                  </div>
                </motion.div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════
           FINAL CTA
         ═══════════════════════════════════════════════════════════ */}
      <section className="py-24 bg-gradient-to-br from-primary-600 via-primary-700 to-primary-800 text-white relative overflow-hidden">
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
          <div className="absolute -top-20 -left-20 w-72 h-72 bg-white/5 rounded-full blur-3xl animate-float" />
          <div className="absolute -bottom-20 -right-20 w-96 h-96 bg-white/5 rounded-full blur-3xl animate-float-slow" />
          <div className="absolute inset-0 opacity-[0.03]" style={{ backgroundImage: 'radial-gradient(circle, white 1px, transparent 1px)', backgroundSize: '28px 28px' }} />
        </div>
        <div className="container-custom text-center relative z-10 max-w-2xl">
          <Reveal>
            <div className="w-16 h-16 mx-auto mb-6 rounded-2xl bg-white/10 backdrop-blur-sm border border-white/10 flex items-center justify-center">
              <RocketLaunchIcon className="h-8 w-8 text-white" />
            </div>
            <h2 className="text-3xl md:text-4xl font-extrabold mb-4">Ready to grow your shop?</h2>
            <p className="opacity-70 mb-8 text-lg">Join ShopNear for free. Your shop can be live in less than 48 hours.</p>

            <ul className="flex flex-wrap justify-center gap-4 text-sm mb-10 text-white/70">
              {['No setup fees', 'No monthly subscription', '24-48 hr onboarding', 'Dedicated support'].map((item, i) => (
                <li key={i} className="flex items-center space-x-1.5">
                  <CheckCircleIcon className="h-4 w-4 text-emerald-400" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>

            <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.96 }}>
              <Link
                to={user?.role === 'shop_owner' ? '/dashboard/my-shops' : '/register?role=shop_owner'}
                className="inline-flex items-center space-x-2 bg-white text-primary-700 px-10 py-4 rounded-xl font-bold text-lg shadow-2xl shadow-black/20 hover:shadow-white/20 transition-all duration-300"
              >
                <span>{user?.role === 'shop_owner' ? 'Go to My Shops' : 'Register Your Shop — Free'}</span>
                <ArrowRightIcon className="h-5 w-5" />
              </Link>
            </motion.div>
          </Reveal>
        </div>
      </section>
    </div>
  );
};

export default SellOnShopNear;

