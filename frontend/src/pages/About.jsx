import React, { useRef } from 'react';
import { motion, useInView } from 'framer-motion';
import { Link } from 'react-router-dom';
import { StaticPageSeo } from '../components/seo/Seo';
import RelatedPages from '../components/seo/RelatedPages';
import { useAuth } from '../context/AuthContext';
import {
  CubeIcon,
  MapPinIcon,
  UserGroupIcon,
  ShieldCheckIcon,
  BoltIcon,
  HeartIcon,
  SparklesIcon,
  ArrowRightIcon,
  CheckBadgeIcon,
} from '@heroicons/react/24/outline';
import { FaBullseye, FaFaceFrown, FaCircleCheck, FaBagShopping, FaStore } from 'react-icons/fa6';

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

const team = [
  'Pavan Jadhav',
  'Nachiket Shinde',
    'Santosh Jadhav',
  'Shoyeb Chaudhari',

  'Saybu Dikale',
    'Afroz Sheikh',
    '+ Many More'

];

const values = [
  { icon: HeartIcon, title: 'Community First', desc: 'Every feature we build puts shops and communities first.', gradient: 'from-pink-500 to-rose-600', bg: 'bg-pink-50' },
  { icon: ShieldCheckIcon, title: 'Trust & Transparency', desc: 'Verified shops, honest pricing, no hidden fees.', gradient: 'from-emerald-500 to-teal-600', bg: 'bg-emerald-50' },
  { icon: BoltIcon, title: 'Move Fast', desc: 'We are a startup. We ship, learn, and improve every week.', gradient: 'from-amber-500 to-orange-500', bg: 'bg-amber-50' },
];

const teamGradients = [
  'from-primary-400 to-primary-600',
  'from-primary-400 to-pink-600',
  'from-emerald-400 to-teal-600',
  'from-amber-400 to-orange-500',
  'from-cyan-400 to-primary-500',
  'from-rose-400 to-red-500',
];

const About = () => {
  const { isAuthenticated } = useAuth();
  return (
    <>
    <StaticPageSeo path="/about" />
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

      <section className="relative min-h-[70vh] flex items-center hero-gradient overflow-hidden">
        {/* Ambient shapes */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute top-20 left-[8%] w-80 h-80 bg-primary-500/15 rounded-full blur-3xl animate-float" />
          <div className="absolute bottom-24 right-[12%] w-[28rem] h-[28rem] bg-primary-500/12 rounded-full blur-3xl animate-float-slow" />
          <div className="absolute top-1/3 right-[8%] w-56 h-56 bg-pink-500/10 rounded-full blur-2xl animate-float-delay" />
          <div className="absolute inset-0 opacity-[0.03]" style={{ backgroundImage: 'radial-gradient(circle, white 1px, transparent 1px)', backgroundSize: '32px 32px' }} />
        </div>

        <div className="container-custom relative z-10 text-center py-20">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}
            className="inline-flex items-center space-x-2 px-5 py-2.5 rounded-full bg-white/10 backdrop-blur-md border border-white/15 text-white/90 text-sm font-medium mb-5 sm:mb-8"
          >
            <SparklesIcon className="h-4 w-4 text-amber-400" />
            <span>Our Story</span>
          </motion.div>

          <motion.h1 className="text-4xl md:text-5xl lg:text-6xl font-extrabold text-white leading-tight mb-6"
            initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4, duration: 0.6 }}
          >
            We believe your neighbourhood shop
            <br />
            <span className="bg-gradient-to-r from-primary-300 via-purple-300 to-pink-300 bg-clip-text text-transparent">
              deserves to be online
            </span>
          </motion.h1>

          <motion.p initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.6 }}
            className="text-lg md:text-xl text-white/55 max-w-3xl mx-auto leading-relaxed"
          >
            Buyntra bridges the gap between offline shops and online customers — so your kirana store, pharmacy, or fashion boutique is visible and discoverable online, even outside opening hours.
          </motion.p>

          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.9 }}
            className="flex flex-wrap justify-center gap-3 sm:gap-6 mt-10"
          >
            {[
              { icon: CheckBadgeIcon, color: 'text-emerald-400', text: 'Verified local shops' },
              { icon: CubeIcon, color: 'text-primary-400', text: 'Real-time stock' },
              { icon: MapPinIcon, color: 'text-amber-400', text: 'Shops near you' },
            ].map((stat, i) => (
              <span key={i} className="flex items-center space-x-2 text-white/50 text-sm">
                <stat.icon className={`h-4 w-4 ${stat.color}`} />
                <span>{stat.text}</span>
              </span>
            ))}
          </motion.div>
        </div>

        <div className="absolute bottom-0 left-0 right-0 h-32 bg-gradient-to-t from-white to-transparent" />
      </section>

      {/* ═══════════════════════════════════════════════════════════
           PROBLEM → SOLUTION
         ═══════════════════════════════════════════════════════════ */}
      <section className="py-24 bg-white">
        <div className="container-custom">
          <Reveal className="text-center mb-14">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-red-50 text-red-600 text-xs font-bold uppercase tracking-wider mb-3">
              <FaBullseye size={11} /> Why We Exist
            </span>
            <h2 className="text-3xl md:text-4xl font-extrabold text-secondary-900">The Problem We're Solving</h2>
          </Reveal>

          <div className="grid md:grid-cols-2 gap-4 sm:gap-8 max-w-5xl mx-auto">
            <Reveal delay={0.1}>
              <motion.div whileHover={{ y: -5 }} className="rounded-2xl p-3.5 sm:p-5 sm:p-8 bg-gradient-to-br from-red-50 to-orange-50 border border-red-100/80 shadow-sm hover:shadow-xl transition-all duration-300">
                <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-red-500 to-orange-500 flex items-center justify-center shadow-lg mb-5"><FaFaceFrown size={24} className="text-white" /></div>
                <h3 className="text-xl font-bold text-red-700 mb-4">The Old Reality</h3>
                <ul className="space-y-3 text-secondary-600 text-sm">
                  {[
                    'Traditional shops are invisible online — no website, no listings',
                    'Customers don\'t know what\'s in stock without calling or visiting',
                    'Big e-commerce platforms ship from warehouses far away',
                    'Shop owners lose sales to online-only competitors',
                  ].map((item, i) => (
                    <li key={i} className="flex items-start space-x-3">
                      <span className="flex-shrink-0 w-5 h-5 mt-0.5 rounded-full bg-red-100 flex items-center justify-center text-red-500 text-xs font-bold">×</span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </motion.div>
            </Reveal>

            <Reveal delay={0.2}>
              <motion.div whileHover={{ y: -5 }} className="rounded-2xl p-3.5 sm:p-5 sm:p-8 bg-gradient-to-br from-emerald-50 to-teal-50 border border-emerald-100/80 shadow-sm hover:shadow-xl transition-all duration-300">
                <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-500 flex items-center justify-center shadow-lg mb-5"><FaCircleCheck size={24} className="text-white" /></div>
                <h3 className="text-xl font-bold text-emerald-700 mb-4">The Buyntra Way</h3>
                <ul className="space-y-3 text-secondary-600 text-sm">
                  {[
                    'Every approved shop gets its own online storefront',
                    'Real-time inventory so customers know before they go',
                    'Delivery or pickup from nearby shops',
                    'Shop owners get online orders, stock management and shop statistics',
                  ].map((item, i) => (
                    <li key={i} className="flex items-start space-x-3">
                      <span className="flex-shrink-0 w-5 h-5 mt-0.5 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-600"><FaCircleCheck size={12} /></span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </motion.div>
            </Reveal>
          </div>
        </div>
      </section>

      <section className="py-24 bg-gradient-to-br from-secondary-50 via-primary-50/30 to-primary-50/30 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-96 h-96 bg-primary-500/5 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2" />
        <div className="container-custom relative z-10">
          <Reveal className="text-center mb-14">
            <span className="inline-flex items-center px-3 py-1 rounded-full bg-primary-100 text-primary-700 text-xs font-bold uppercase tracking-wider mb-3">
              <BoltIcon className="h-3.5 w-3.5 mr-1" /> What Drives Us
            </span>
            <h2 className="text-3xl md:text-4xl font-extrabold text-secondary-900">Our Core Values</h2>
          </Reveal>

          <div className="grid md:grid-cols-3 gap-4 sm:gap-8 max-w-4xl mx-auto">
            {values.map((val, i) => (
              <Reveal key={i} delay={i * 0.12}>
                <motion.div whileHover={{ y: -8 }}
                  className="bg-white rounded-2xl p-3.5 sm:p-5 sm:p-8 border border-secondary-100 shadow-sm hover:shadow-2xl transition-all duration-300 text-center group h-full"
                >
                  <div className={`w-14 h-14 mx-auto mb-5 rounded-2xl bg-gradient-to-br ${val.gradient} flex items-center justify-center shadow-lg group-hover:scale-110 group-hover:rotate-3 transition-all duration-300`}>
                    <val.icon className="h-7 w-7 text-white" />
                  </div>
                  <h3 className="text-lg font-bold text-secondary-900 mb-2 group-hover:text-primary-600 transition-colors">{val.title}</h3>
                  <p className="text-sm text-secondary-500 leading-relaxed">{val.desc}</p>
                </motion.div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="py-24 bg-white">
        <div className="container-custom">
          <Reveal className="text-center mb-14">
            <span className="inline-flex items-center px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 text-xs font-bold uppercase tracking-wider mb-3">
              <UserGroupIcon className="h-3.5 w-3.5 mr-1" /> The Team
            </span>
            <h2 className="text-3xl md:text-4xl font-extrabold text-secondary-900">Built by people who care</h2>
            <p className="text-secondary-500 mt-2 max-w-xl mx-auto">A small, passionate team working to revolutionise how India shops from nearby stores.</p>
          </Reveal>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-6 max-w-5xl mx-auto">
            {team.map((member, i) => (
              <Reveal key={i} delay={i * 0.1}>
                <motion.div whileHover={{ y: -8 }}
                  className="bg-white rounded-2xl p-7 border border-secondary-100 shadow-sm hover:shadow-2xl transition-all duration-300 text-center group"
                >
                  <div className={`w-20 h-20 mx-auto mb-5 rounded-full bg-gradient-to-br ${teamGradients[i % teamGradients.length]} flex items-center justify-center text-white text-2xl font-extrabold shadow-lg ring-4 ring-white group-hover:ring-primary-100 transition-all duration-300 group-hover:scale-110`}>
                    {member.charAt(0)}
                  </div>
                  <h3 className="font-bold text-secondary-900 text-lg group-hover:text-primary-600 transition-colors">{member}</h3>
                </motion.div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════
           CTA — only for unauthenticated visitors
         ═══════════════════════════════════════════════════════════ */}
      {!isAuthenticated && <section className="py-24 bg-gradient-to-br from-primary-600 via-primary-700 to-primary-800 text-white relative overflow-hidden">
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
          <div className="absolute -top-20 -left-20 w-72 h-72 bg-white/5 rounded-full blur-3xl animate-float" />
          <div className="absolute -bottom-20 -right-20 w-96 h-96 bg-white/5 rounded-full blur-3xl animate-float-slow" />
          <div className="absolute inset-0 opacity-[0.03]" style={{ backgroundImage: 'radial-gradient(circle, white 1px, transparent 1px)', backgroundSize: '28px 28px' }} />
        </div>
        <div className="container-custom relative z-10">
          <Reveal>
            <div className="max-w-4xl mx-auto">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-8">
                {/* For Customers */}
                <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-3.5 sm:p-5 sm:p-8 border border-white/10">
                  <div className="mb-4"><FaBagShopping size={36} /></div>
                  <h3 className="text-2xl font-extrabold mb-3">I'm a Customer</h3>
                  <p className="text-white/60 text-sm leading-relaxed mb-6">Discover the best of your neighbourhood. Find products, compare prices, and get everything delivered fast.</p>
                  <motion.div whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.96 }}>
                    <Link to="/register" className="inline-flex items-center space-x-2 bg-white text-primary-700 px-7 py-3.5 rounded-xl font-bold shadow-xl hover:shadow-2xl transition-all duration-300">
                      <span>Start Shopping</span>
                      <ArrowRightIcon className="h-4 w-4" />
                    </Link>
                  </motion.div>
                </div>

                {/* For Shop Owners */}
                <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-3.5 sm:p-5 sm:p-8 border border-white/10">
                  <div className="mb-4"><FaStore size={36} /></div>
                  <h3 className="text-2xl font-extrabold mb-3">I'm a Shop Owner</h3>
                  <p className="text-white/60 text-sm leading-relaxed mb-6">Put your shop on the digital map. Reach customers near your shop and take orders online.</p>
                  <motion.div whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.96 }}>
                    <Link to="/register?role=shop_owner" className="inline-flex items-center space-x-2 bg-white text-primary-700 px-7 py-3.5 rounded-xl font-bold shadow-xl hover:shadow-2xl transition-all duration-300">
                      <span>Register Your Shop</span>
                      <ArrowRightIcon className="h-4 w-4" />
                    </Link>
                  </motion.div>
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </section>}

      <RelatedPages page="/about" />
    </div>
    </>
  );
};

export default About;
