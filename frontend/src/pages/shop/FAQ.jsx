import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronDownIcon } from '@heroicons/react/24/outline';
import { Link } from 'react-router-dom';

const FAQ = () => {
  const [openCategory, setOpenCategory] = useState('general');
  const [openQuestions, setOpenQuestions] = useState({});

  const categories = [
    { id: 'general', name: 'General Questions', icon: '❓' },
    { id: 'customers', name: 'For Customers', icon: '🛍️' },
    { id: 'shop-owners', name: 'For Shop Owners', icon: '🏪' },
    { id: 'orders', name: 'Orders & Payments', icon: '💰' },
    { id: 'delivery', name: 'Delivery & Pickup', icon: '🚚' },
    { id: 'account', name: 'Account & Security', icon: '🔒' },
  ];

  const faqs = {
    general: [
      {
        question: 'What is ShopNear?',
        answer: 'ShopNear is a platform that connects customers with local shops, allowing you to discover nearby stores, check real-time product availability, and either purchase online or visit in person.'
      },
      {
        question: 'Is ShopNear free to use?',
        answer: 'Yes, ShopNear is completely free for customers. Shop owners pay a small commission only on successful orders.'
      },
      {
        question: 'Which cities are currently covered?',
        answer: 'We currently operate in 50+ cities across India including Mumbai, Delhi, Bangalore, Hyderabad, Chennai, Pune, Kolkata, and more. Check our app for your city availability.'
      },
      {
        question: 'How do you verify shops?',
        answer: 'We verify each shop by checking their GST number, business license, physical location, and conducting a manual verification process before approval.'
      },
    ],
    customers: [
      {
        question: 'How do I find shops near me?',
        answer: 'Enable location access on our website or app, and we\'ll show you all verified shops near your location. You can also search by city or pincode.'
      },
      {
        question: 'Can I check if a product is in stock before visiting?',
        answer: 'Absolutely! Each product listing shows real-time stock availability. You can see exactly how many items are available at each shop.'
      },
      {
        question: 'Do I need to create an account to shop?',
        answer: 'Yes, you need to create an account to place orders. However, you can browse shops and check product availability without logging in.'
      },
      {
        question: 'Can I order from multiple shops at once?',
        answer: 'Orders are processed per shop. You\'ll need to place separate orders for items from different shops as each shop manages their own inventory and delivery.'
      },
    ],
    'shop-owners': [
      {
        question: 'How do I register my shop?',
        answer: 'Click on "Register" and select "Shop Owner" role. Fill in your shop details, upload required documents, and wait for verification (usually 24-48 hours).'
      },
      {
        question: 'What documents do I need to register?',
        answer: 'You\'ll need your GST certificate, business license, shop photos, and valid ID proof of the owner.'
      },
      {
        question: 'How much commission do you charge?',
        answer: 'We charge a competitive commission of 5-10% on successful orders, depending on your business category and order volume.'
      },
      {
        question: 'How do I update my inventory?',
        answer: 'Use our shop owner dashboard to add products, update quantities, and manage inventory in real-time. You can also use bulk upload for multiple products.'
      },
      {
        question: 'Can I have multiple shops under one account?',
        answer: 'Yes, as a shop owner you can register and manage multiple shops under a single account.'
      },
    ],
    orders: [
      {
        question: 'How do I place an order?',
        answer: 'Browse products, add items to cart, proceed to checkout, choose payment method, and confirm your order. You\'ll receive a confirmation once the shop accepts.'
      },
      {
        question: 'What payment methods are accepted?',
        answer: 'We accept Razorpay (credit/debit cards, UPI, net banking) and cash on delivery (where available).'
      },
      {
        question: 'Can I cancel my order?',
        answer: 'Yes, you can cancel orders before the shop accepts them. Once accepted, you\'ll need to contact the shop directly for cancellation.'
      },
      {
        question: 'How do I get a refund?',
        answer: 'Refunds are processed automatically if the shop rejects your order after payment. For other cases, contact our support team.'
      },
    ],
    delivery: [
      {
        question: 'How does delivery work?',
        answer: 'Delivery is managed by the shop. Each shop has its own delivery radius and charges. You can see delivery availability during checkout.'
      },
      {
        question: 'How long does delivery take?',
        answer: 'Delivery time varies by shop and your location. Most shops deliver within 30-60 minutes. You\'ll get an estimated time during checkout.'
      },
      {
        question: 'Can I pick up my order instead?',
        answer: 'Yes, many shops offer in-store pickup. You can select this option during checkout and collect your items at your convenience.'
      },
      {
        question: 'What if my order is delayed?',
        answer: 'You can track your order status in real-time. For delays, contact the shop directly through the contact details provided in your order.'
      },
    ],
    account: [
      {
        question: 'How do I reset my password?',
        answer: 'Click on "Forgot Password" on the login page and follow the instructions sent to your email.'
      },
      {
        question: 'How do I update my profile information?',
        answer: 'Go to your Profile page after logging in. You can update your name, phone number, and other details there.'
      },
      {
        question: 'Is my payment information secure?',
        answer: 'Yes, all payments are processed through Razorpay\'s secure payment gateway. We never store your payment details.'
      },
      {
        question: 'How do I delete my account?',
        answer: 'Contact our support team to request account deletion. Note that this action is irreversible.'
      },
    ],
  };

  const toggleQuestion = (categoryId, index) => {
    setOpenQuestions(prev => ({
      ...prev,
      [`${categoryId}-${index}`]: !prev[`${categoryId}-${index}`]
    }));
  };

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
            Frequently Asked Questions
          </motion.h1>
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="text-xl opacity-90 max-w-2xl mx-auto"
          >
            Find answers to common questions about ShopNear
          </motion.p>
        </div>
      </section>

      {/* Search Bar */}
      <section className="py-8 bg-secondary-50">
        <div className="container-custom">
          <div className="max-w-2xl mx-auto">
            <div className="relative">
              <input
                type="text"
                placeholder="Search FAQs..."
                className="w-full px-4 py-3 pl-12 pr-4 border border-secondary-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
              />
              <svg
                className="absolute left-4 top-3.5 h-5 w-5 text-secondary-400"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                />
              </svg>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ Content */}
      <section className="py-16">
        <div className="container-custom">
          <div className="flex flex-col lg:flex-row gap-8">
            {/* Category Sidebar */}
            <div className="lg:w-1/4">
              <div className="card p-4 sticky top-24">
                <h3 className="font-semibold text-lg mb-4">Categories</h3>
                <div className="space-y-2">
                  {categories.map((category) => (
                    <button
                      key={category.id}
                      onClick={() => setOpenCategory(category.id)}
                      className={`w-full text-left px-4 py-3 rounded-lg transition-colors ${
                        openCategory === category.id
                          ? 'bg-primary-50 text-primary-700'
                          : 'hover:bg-secondary-100'
                      }`}
                    >
                      <span className="mr-2">{category.icon}</span>
                      {category.name}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* FAQ List */}
            <div className="lg:w-3/4">
              <div className="card p-6">
                <h2 className="text-2xl font-bold mb-6">
                  {categories.find(c => c.id === openCategory)?.name}
                </h2>

                <div className="space-y-4">
                  {faqs[openCategory]?.map((faq, index) => (
                    <motion.div
                      key={index}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: index * 0.1 }}
                      className="border border-secondary-200 rounded-lg overflow-hidden"
                    >
                      <button
                        onClick={() => toggleQuestion(openCategory, index)}
                        className="w-full px-6 py-4 text-left flex justify-between items-center hover:bg-secondary-50 transition-colors"
                      >
                        <span className="font-semibold">{faq.question}</span>
                        <ChevronDownIcon
                          className={`h-5 w-5 text-secondary-500 transition-transform ${
                            openQuestions[`${openCategory}-${index}`] ? 'rotate-180' : ''
                          }`}
                        />
                      </button>
                      <AnimatePresence>
                        {openQuestions[`${openCategory}-${index}`] && (
                          <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: 'auto', opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            transition={{ duration: 0.3 }}
                            className="border-t border-secondary-200"
                          >
                            <div className="px-6 py-4 bg-secondary-50">
                              <p className="text-secondary-600">{faq.answer}</p>
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </motion.div>
                  ))}
                </div>

                {!faqs[openCategory]?.length && (
                  <p className="text-center text-secondary-500 py-8">
                    No FAQs available for this category
                  </p>
                )}
              </div>

              {/* Still Have Questions */}
              <div className="card p-8 mt-8 text-center">
                <h3 className="text-xl font-semibold mb-4">Still Have Questions?</h3>
                <p className="text-secondary-600 mb-6">
                  Can't find the answer you're looking for? Please reach out to our support team.
                </p>
                <div className="flex flex-col sm:flex-row gap-4 justify-center">
                  <Link to="/contact" className="btn-primary">
                    Contact Us
                  </Link>
                  <a href="mailto:support@shopnear.com" className="btn-outline">
                    Email Support
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Quick Help Section */}
      <section className="py-16 bg-secondary-50">
        <div className="container-custom">
          <h2 className="text-3xl font-bold text-center mb-12">Quick Help Topics</h2>
          <div className="grid md:grid-cols-3 gap-6">
            {[
              {
                title: 'Getting Started',
                icon: '🚀',
                items: ['How to create an account', 'How to find shops', 'How to search products']
              },
              {
                title: 'Orders & Payments',
                icon: '💳',
                items: ['How to place an order', 'Payment methods', 'Order cancellation policy']
              },
              {
                title: 'Shops & Inventory',
                icon: '🏪',
                items: ['Shop verification process', 'Updating inventory', 'Managing products']
              },
            ].map((topic, index) => (
              <motion.div
                key={index}
                whileHover={{ y: -5 }}
                className="card p-6"
              >
                <div className="text-4xl mb-4">{topic.icon}</div>
                <h3 className="text-xl font-semibold mb-4">{topic.title}</h3>
                <ul className="space-y-2">
                  {topic.items.map((item, i) => (
                    <li key={i}>
                      <button className="text-primary-600 hover:text-primary-700 text-sm">
                        {item} →
                      </button>
                    </li>
                  ))}
                </ul>
              </motion.div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};

export default FAQ;