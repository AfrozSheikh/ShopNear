import React from 'react';
import { motion } from 'framer-motion';

const TermsOfService = () => {
  return (
    <div className="min-h-screen bg-secondary-50 py-12">
      <div className="container-custom">
        <div className="max-w-4xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white rounded-lg shadow-sm p-8"
          >
            <h1 className="text-3xl font-bold mb-6">Terms of Service</h1>
            <p className="text-secondary-600 mb-8">Last updated: March 2025</p>

            <div className="space-y-6">
              <section>
                <h2 className="text-xl font-semibold mb-3">1. Acceptance of Terms</h2>
                <p className="text-secondary-600">
                  By accessing or using ShopNear, you agree to be bound by these Terms of Service. 
                  If you do not agree to these terms, please do not use our services.
                </p>
              </section>

              <section>
                <h2 className="text-xl font-semibold mb-3">2. Description of Service</h2>
                <p className="text-secondary-600">
                  ShopNear provides a platform that connects customers with local shops, enabling 
                  product discovery, inventory checking, and order placement. We are not a seller 
                  of products but facilitate transactions between customers and shops.
                </p>
              </section>

              <section>
                <h2 className="text-xl font-semibold mb-3">3. User Accounts</h2>
                <p className="text-secondary-600">
                  You are responsible for maintaining the confidentiality of your account credentials. 
                  You agree to notify us immediately of any unauthorized use of your account.
                </p>
              </section>

              <section>
                <h2 className="text-xl font-semibold mb-3">4. Shop Owner Terms</h2>
                <p className="text-secondary-600">
                  If you register as a shop owner, you agree to:
                </p>
                <ul className="list-disc ml-6 mt-2 text-secondary-600">
                  <li>Provide accurate information about your shop</li>
                  <li>Maintain accurate inventory levels</li>
                  <li>Fulfill orders in a timely manner</li>
                  <li>Pay applicable commissions on successful orders</li>
                  <li>Comply with all applicable laws and regulations</li>
                </ul>
              </section>

              <section>
                <h2 className="text-xl font-semibold mb-3">5. Customer Terms</h2>
                <p className="text-secondary-600">
                  As a customer, you agree to:
                </p>
                <ul className="list-disc ml-6 mt-2 text-secondary-600">
                  <li>Provide accurate information when placing orders</li>
                  <li>Pay for orders in a timely manner</li>
                  <li>Not misuse the platform or engage in fraudulent activity</li>
                </ul>
              </section>

              <section>
                <h2 className="text-xl font-semibold mb-3">6. Payments and Fees</h2>
                <p className="text-secondary-600">
                  ShopNear uses Razorpay for payment processing. Shop owners agree to pay applicable 
                  commissions on successful orders. Customers agree to pay the total amount shown at checkout.
                </p>
              </section>

              <section>
                <h2 className="text-xl font-semibold mb-3">7. Cancellations and Refunds</h2>
                <p className="text-secondary-600">
                  Orders can be cancelled before acceptance by the shop. Refunds are processed according 
                  to our refund policy. Contact support for assistance with cancellations or refunds.
                </p>
              </section>

              <section>
                <h2 className="text-xl font-semibold mb-3">8. Limitation of Liability</h2>
                <p className="text-secondary-600">
                  ShopNear is not liable for any indirect, incidental, or consequential damages arising 
                  from your use of the platform. Our total liability is limited to the amount you paid 
                  for the specific transaction giving rise to the claim.
                </p>
              </section>

              <section>
                <h2 className="text-xl font-semibold mb-3">9. Changes to Terms</h2>
                <p className="text-secondary-600">
                  We reserve the right to modify these terms at any time. Continued use of the platform 
                  after changes constitutes acceptance of the new terms.
                </p>
              </section>

              <section>
                <h2 className="text-xl font-semibold mb-3">10. Contact Information</h2>
                <p className="text-secondary-600">
                  For questions about these Terms, contact us at:
                  <br />
                  Email: legal@shopnear.com
                  <br />
                  Address: 123 Tech Park, Electronic City, Bangalore - 560100
                </p>
              </section>
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  );
};

export default TermsOfService;