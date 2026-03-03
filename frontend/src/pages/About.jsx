import React from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';

const About = () => {
  const stats = [
    { label: 'Active Shops', value: '10,000+' },
    { label: 'Happy Customers', value: '500,000+' },
    { label: 'Cities Covered', value: '50+' },
    { label: 'Products Listed', value: '1M+' },
  ];

  const team = [
    {
      name: 'Rajesh Kumar',
      role: 'Founder & CEO',
      image: '/images/team/team-1.jpg',
      bio: 'Former retail tech executive with 15+ years of experience'
    },
    {
      name: 'Priya Sharma',
      role: 'CTO',
      image: '/images/team/team-2.jpg',
      bio: 'Ex-Amazon, passionate about local commerce technology'
    },
    {
      name: 'Amit Patel',
      role: 'Head of Operations',
      image: '/images/team/team-3.jpg',
      bio: 'Building bridges between shops and customers'
    },
    {
      name: 'Neha Singh',
      role: 'Customer Success',
      image: '/images/team/team-4.jpg',
      bio: 'Dedicated to helping shops grow their business'
    },
  ];

  return (
    <div className="min-h-screen">
      {/* Hero Section */}
      <section className="bg-gradient-to-r from-primary-600 to-primary-800 text-white py-20">
        <div className="container-custom text-center">
          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-4xl md:text-5xl font-bold mb-6"
          >
            Empowering Local Commerce
          </motion.h1>
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="text-xl opacity-90 max-w-3xl mx-auto"
          >
            We're on a mission to bridge the gap between local shops and customers,
            making neighborhood shopping convenient and accessible for everyone.
          </motion.p>
        </div>
      </section>

      {/* Stats Section */}
      <section className="py-16">
        <div className="container-custom">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            {stats.map((stat, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
                className="text-center"
              >
                <div className="text-3xl md:text-4xl font-bold text-primary-600 mb-2">
                  {stat.value}
                </div>
                <div className="text-secondary-600">{stat.label}</div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Story Section */}
      <section className="py-16 bg-secondary-50">
        <div className="container-custom">
          <div className="grid md:grid-cols-2 gap-12 items-center">
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
            >
              <h2 className="text-3xl font-bold mb-6">Our Story</h2>
              <div className="space-y-4 text-secondary-600">
                <p>
                  Founded in 2024, ShopNear was born out of a simple observation: 
                  while e-commerce giants were thriving, local shops were struggling 
                  to reach customers in the digital age.
                </p>
                <p>
                  We realized that people love shopping locally - they just need a 
                  convenient way to discover what's available nearby. That's why we 
                  built ShopNear, a platform that brings the inventory of local shops 
                  online while keeping the shopping experience personal and immediate.
                </p>
                <p>
                  Today, we're proud to serve thousands of shops and hundreds of 
                  thousands of customers across India, helping local businesses thrive 
                  in the digital era.
                </p>
              </div>
            </motion.div>
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              className="relative"
            >
              <img
                src="/images/about-story.jpg"
                alt="Our Story"
                className="rounded-lg shadow-xl"
              />
              <div className="absolute -bottom-6 -left-6 bg-white p-4 rounded-lg shadow-lg">
                <p className="text-primary-600 font-bold text-xl">2024</p>
                <p className="text-sm text-secondary-600">Year Founded</p>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Mission & Vision */}
      <section className="py-16">
        <div className="container-custom">
          <div className="grid md:grid-cols-2 gap-8">
            <motion.div
              whileHover={{ y: -5 }}
              className="card p-8"
            >
              <div className="bg-primary-100 w-16 h-16 rounded-full flex items-center justify-center mb-6">
                <svg className="h-8 w-8 text-primary-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                </svg>
              </div>
              <h3 className="text-2xl font-bold mb-4">Our Mission</h3>
              <p className="text-secondary-600">
                To empower local businesses with technology that helps them compete 
                and thrive in the digital age, while providing customers with a 
                seamless way to discover and shop from their neighborhood stores.
              </p>
            </motion.div>

            <motion.div
              whileHover={{ y: -5 }}
              className="card p-8"
            >
              <div className="bg-primary-100 w-16 h-16 rounded-full flex items-center justify-center mb-6">
                <svg className="h-8 w-8 text-primary-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                </svg>
              </div>
              <h3 className="text-2xl font-bold mb-4">Our Vision</h3>
              <p className="text-secondary-600">
                To create a world where every local shop has a digital presence, 
                and every customer can easily find and support businesses in their 
              </p>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Values Section */}
      <section className="py-16 bg-secondary-50">
        <div className="container-custom">
          <h2 className="text-3xl font-bold text-center mb-12">Our Core Values</h2>
          <div className="grid md:grid-cols-3 gap-8">
            {[
              {
                title: 'Customer First',
                description: 'Everything we do is focused on creating the best experience for our users',
                icon: '❤️'
              },
              {
                title: 'Empower Local',
                description: 'We believe in the power of local businesses and communities',
                icon: '🏪'
              },
              {
                title: 'Innovation',
                description: 'Constantly improving our platform with the latest technology',
                icon: '💡'
              },
              {
                title: 'Trust & Transparency',
                description: 'Building trust through verified shops and transparent operations',
                icon: '🤝'
              },
              {
                title: 'Simplicity',
                description: 'Making complex technology simple and accessible for everyone',
                icon: '✨'
              },
              {
                title: 'Growth Together',
                description: 'When our shops grow, we grow. Success is shared.',
                icon: '📈'
              },
            ].map((value, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
                className="text-center"
              >
                <div className="text-4xl mb-4">{value.icon}</div>
                <h3 className="text-xl font-semibold mb-2">{value.title}</h3>
                <p className="text-secondary-600">{value.description}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Team Section */}
      <section className="py-16">
        <div className="container-custom">
          <h2 className="text-3xl font-bold text-center mb-4">Meet Our Team</h2>
          <p className="text-secondary-600 text-center mb-12 max-w-2xl mx-auto">
            Passionate individuals working together to revolutionize local commerce
          </p>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
            {team.map((member, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
                className="text-center"
              >
                <div className="relative mb-4 mx-auto w-48 h-48">
                  <img
                    src={member.image}
                    alt={member.name}
                    className="w-full h-full rounded-full object-cover border-4 border-primary-100"
                  />
                </div>
                <h3 className="text-xl font-semibold mb-1">{member.name}</h3>
                <p className="text-primary-600 mb-2">{member.role}</p>
                <p className="text-secondary-600 text-sm">{member.bio}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-16 bg-primary-600">
        <div className="container-custom text-center text-white">
          <h2 className="text-3xl font-bold mb-4">Join Us in Empowering Local Commerce</h2>
          <p className="text-xl mb-8 opacity-90">
            Whether you're a shop owner or a customer, be part of the local shopping revolution
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link to="/register?role=shop_owner" className="bg-white text-primary-600 px-8 py-3 rounded-lg font-semibold hover:bg-secondary-100 transition-colors">
              Register Your Shop
            </Link>
            <Link to="/register" className="border-2 border-white text-white px-8 py-3 rounded-lg font-semibold hover:bg-white hover:text-primary-600 transition-colors">
              Shop with Us
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
};

export default About;