import React from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import {
  BuildingStorefrontIcon,
  CubeIcon,
  MapPinIcon,
  UserGroupIcon,
  ShieldCheckIcon,
  BoltIcon,
  HeartIcon,
} from '@heroicons/react/24/outline';

const Reveal = ({ children, delay = 0, className = '' }) => (
  <motion.div
    initial={{ opacity: 0, y: 30 }}
    whileInView={{ opacity: 1, y: 0 }}
    viewport={{ once: true, margin: '-50px' }}
    transition={{ duration: 0.6, delay, ease: [0.22, 1, 0.36, 1] }}
    className={className}
  >
    {children}
  </motion.div>
);

const stats = [
  { icon: BuildingStorefrontIcon, value: '1,200+', label: 'Shops Onboarded', color: 'from-blue-500 to-indigo-600' },
  { icon: CubeIcon, value: '25,000+', label: 'Products Listed', color: 'from-purple-500 to-pink-600' },
  { icon: MapPinIcon, value: '12+', label: 'Cities Active', color: 'from-emerald-500 to-teal-600' },
  { icon: UserGroupIcon, value: '80,000+', label: 'Happy Customers', color: 'from-orange-500 to-red-500' },
];

const team = [
  { name: 'Rajesh Kumar', role: 'Founder & CEO', bio: 'Former retail exec. Believes local shops deserve a digital future.', gradient: 'from-blue-400 to-indigo-600' },
  { name: 'Priya Sharma', role: 'CTO', bio: 'Ex-Amazon engineer. Building the tech that powers local commerce.', gradient: 'from-purple-400 to-pink-600' },
  { name: 'Amit Patel', role: 'Head of Growth', bio: 'Obsessed with helping shop owners grow their customer base.', gradient: 'from-emerald-400 to-teal-600' },
  { name: 'Neha Singh', role: 'Customer Success', bio: 'Makes sure every shop owner and customer feels supported.', gradient: 'from-amber-400 to-orange-500' },
];

const values = [
  { icon: HeartIcon, title: 'Local First', desc: 'Every feature we build puts local shops and communities first.', color: 'text-pink-500', bg: 'bg-pink-50' },
  { icon: ShieldCheckIcon, title: 'Trust & Transparency', desc: 'Verified shops, honest pricing, no hidden fees.', color: 'text-emerald-600', bg: 'bg-emerald-50' },
  { icon: BoltIcon, title: 'Move Fast', desc: 'We are a startup. We ship, learn, and improve every week.', color: 'text-amber-500', bg: 'bg-amber-50' },
];

const About = () => {
  return (
    <div className="min-h-screen">
      {/* ── Hero ── */}
      <section className="relative bg-gradient-to-br from-secondary-900 via-primary-900 to-purple-900 text-white py-24 overflow-hidden">
        <div className="absolute inset-0 opacity-[0.04]" style={{ backgroundImage: 'radial-gradient(circle, white 1px, transparent 1px)', backgroundSize: '28px 28px' }} />
        <div className="container-custom relative z-10 text-center">
          <Reveal>
            <span className="inline-block text-xs font-bold tracking-widest uppercase text-primary-400 mb-4">Our Story</span>
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-extrabold mb-6 leading-tight">
              We believe your neighbourhood shop<br />
              <span className="bg-gradient-to-r from-primary-300 via-purple-300 to-pink-300 bg-clip-text text-transparent">
                deserves to be online
              </span>
            </h1>
            <p className="text-lg md:text-xl text-white/60 max-w-3xl mx-auto">
              ShopNear bridges the gap between offline local shops and online customers — so your kirana store, pharmacy, or fashion boutique is visible, discoverable, and open 24/7.
            </p>
          </Reveal>
        </div>
      </section>

      {/* ── Problem → Solution ── */}
      <section className="py-20 bg-white">
        <div className="container-custom">
          <Reveal className="text-center mb-14">
            <span className="text-xs font-bold tracking-widest uppercase text-primary-600">Why We Exist</span>
            <h2 className="text-3xl md:text-4xl font-extrabold mt-2 text-secondary-900">The Problem We're Solving</h2>
          </Reveal>
          <div className="grid md:grid-cols-2 gap-8 max-w-5xl mx-auto">
            <Reveal delay={0.1}>
              <div className="rounded-2xl p-8 bg-red-50 border border-red-100">
                <div className="text-3xl mb-4">😟</div>
                <h3 className="text-xl font-bold text-red-700 mb-3">The Old Reality</h3>
                <ul className="space-y-2.5 text-secondary-600 text-sm">
                  {[
                    'Local shops are invisible online — no website, no listings',
                    'Customers don\'t know what\'s in stock without calling or visiting',
                    'Big e-commerce platforms ship from warehouses far away',
                    'Shop owners lose sales to online-only competitors',
                  ].map((item, i) => (
                    <li key={i} className="flex items-start space-x-2">
                      <span className="text-red-400 mt-0.5">✗</span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </Reveal>
            <Reveal delay={0.2}>
              <div className="rounded-2xl p-8 bg-emerald-50 border border-emerald-100">
                <div className="text-3xl mb-4">✅</div>
                <h3 className="text-xl font-bold text-emerald-700 mb-3">The ShopNear Way</h3>
                <ul className="space-y-2.5 text-secondary-600 text-sm">
                  {[
                    'Every local shop gets an online storefront in minutes',
                    'Real-time inventory so customers know before they go',
                    'Hyperlocal delivery in 30–60 mins from nearby shops',
                    'Shop owners get orders, analytics & tools to grow',
                  ].map((item, i) => (
                    <li key={i} className="flex items-start space-x-2">
                      <span className="text-emerald-500 mt-0.5">✓</span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* ── Stats ── */}
      <section className="py-16 bg-gradient-to-r from-primary-50 via-purple-50 to-pink-50">
        <div className="container-custom">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            {stats.map((stat, i) => (
              <Reveal key={i} delay={i * 0.1}>
                <motion.div whileHover={{ y: -4 }} className="bg-white rounded-2xl p-6 shadow-sm border border-secondary-100 text-center">
                  <div className={`w-12 h-12 mx-auto mb-3 rounded-xl bg-gradient-to-br ${stat.color} flex items-center justify-center`}>
                    <stat.icon className="h-6 w-6 text-white" />
                  </div>
                  <div className="text-2xl md:text-3xl font-extrabold text-secondary-900">{stat.value}</div>
                  <p className="text-sm text-secondary-500 mt-1">{stat.label}</p>
                </motion.div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ── Values ── */}
      <section className="py-20 bg-white">
        <div className="container-custom">
          <Reveal className="text-center mb-14">
            <span className="text-xs font-bold tracking-widest uppercase text-primary-600">What Drives Us</span>
            <h2 className="text-3xl md:text-4xl font-extrabold mt-2 text-secondary-900">Our Core Values</h2>
          </Reveal>
          <div className="grid md:grid-cols-3 gap-8 max-w-4xl mx-auto">
            {values.map((val, i) => (
              <Reveal key={i} delay={i * 0.12}>
                <motion.div whileHover={{ y: -5 }} className="text-center p-8 rounded-2xl border border-secondary-100 shadow-sm hover:shadow-lg transition-all duration-300">
                  <div className={`w-14 h-14 mx-auto mb-4 rounded-2xl ${val.bg} flex items-center justify-center`}>
                    <val.icon className={`h-7 w-7 ${val.color}`} />
                  </div>
                  <h3 className="text-lg font-bold text-secondary-900 mb-2">{val.title}</h3>
                  <p className="text-sm text-secondary-500 leading-relaxed">{val.desc}</p>
                </motion.div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ── Team ── */}
      <section className="py-20 bg-secondary-50">
        <div className="container-custom">
          <Reveal className="text-center mb-14">
            <span className="text-xs font-bold tracking-widest uppercase text-primary-600">The Team</span>
            <h2 className="text-3xl md:text-4xl font-extrabold mt-2 text-secondary-900">Built by people who care</h2>
            <p className="text-secondary-500 mt-3 max-w-xl mx-auto">A small, passionate team working to revolutionise how India shops locally.</p>
          </Reveal>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6 max-w-5xl mx-auto">
            {team.map((member, i) => (
              <Reveal key={i} delay={i * 0.1}>
                <motion.div whileHover={{ y: -6 }} className="bg-white rounded-2xl p-6 border border-secondary-100 shadow-sm hover:shadow-lg transition-all duration-300 text-center">
                  <div className={`w-20 h-20 mx-auto mb-4 rounded-full bg-gradient-to-br ${member.gradient} flex items-center justify-center text-white text-2xl font-extrabold shadow-lg`}>
                    {member.name.charAt(0)}
                  </div>
                  <h3 className="font-bold text-secondary-900 text-lg">{member.name}</h3>
                  <p className="text-sm text-primary-600 font-semibold mb-2">{member.role}</p>
                  <p className="text-xs text-secondary-500 leading-relaxed">{member.bio}</p>
                </motion.div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ── CTA ── */}
      <section className="py-20 bg-gradient-to-br from-primary-600 via-primary-700 to-purple-800 text-white relative overflow-hidden">
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
          <div className="absolute -top-20 -left-20 w-60 h-60 bg-white/5 rounded-full blur-2xl" />
          <div className="absolute -bottom-20 -right-20 w-80 h-80 bg-white/5 rounded-full blur-2xl" />
        </div>
        <div className="container-custom text-center relative z-10">
          <Reveal>
            <h2 className="text-3xl md:text-4xl font-extrabold mb-4">Join the local commerce revolution</h2>
            <p className="text-lg opacity-80 max-w-xl mx-auto mb-10">
              Whether you're a customer looking for what's nearby, or a shop owner ready to go digital — ShopNear is for you.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.96 }}>
                <Link to="/register?role=shop_owner" className="inline-block bg-white text-primary-700 px-8 py-4 rounded-xl font-bold text-lg shadow-2xl shadow-black/20 hover:shadow-white/20 transition-all duration-300">
                  Register Your Shop — Free
                </Link>
              </motion.div>
              <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.96 }}>
                <Link to="/shops" className="inline-block border-2 border-white/30 text-white px-8 py-4 rounded-xl font-bold text-lg hover:bg-white/10 transition-all duration-300">
                  Explore Local Shops
                </Link>
              </motion.div>
            </div>
          </Reveal>
        </div>
      </section>
    </div>
  );
};

export default About;