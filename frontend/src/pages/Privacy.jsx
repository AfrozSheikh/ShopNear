import React from 'react';
import { motion } from 'framer-motion';

const PrivacyPolicy = () => {
  return (
    <div className="min-h-screen bg-secondary-50 py-12">
      <div className="container-custom">
        <div className="max-w-4xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white rounded-lg shadow-sm p-8"
          >
            <h1 className="text-3xl font-bold mb-6">Privacy Policy</h1>
            <p className="text-secondary-600 mb-8">Last updated: March 2025</p>

            <div className="space-y-6">
              <section>
                <h2 className="text-xl font-semibold mb-3">1. Information We Collect</h2>
                <p className="text-secondary-600">
                  We collect information you provide directly to us, such as when you create an account, 
                  list a shop, make a purchase, or contact us for support. This may include your name, 
                  email address, phone number, and payment information.
                </p>
              </section>

              <section>
                <h2 className="text-xl font-semibold mb-3">2. How We Use Your Information</h2>
                <p className="text-secondary-600">
                  We use the information we collect to:
                </p>
                <ul className="list-disc ml-6 mt-2 text-secondary-600">
                  <li>Provide, maintain, and improve our services</li>
                  <li>Process transactions and send related information</li>
                  <li>Send you technical notices, updates, and support messages</li>
                  <li>Respond to your comments and questions</li>
                  <li>Personalize your experience on our platform</li>
                </ul>
              </section>

              <section>
                <h2 className="text-xl font-semibold mb-3">3. Sharing of Information</h2>
                <p className="text-secondary-600">
                  We do not share your personal information with third parties except as described in this policy. 
                  We may share information with:
                </p>
                <ul className="list-disc ml-6 mt-2 text-secondary-600">
                  <li>Shops when you place an order (necessary for fulfillment)</li>
                  <li>Service providers who perform services on our behalf</li>
                  <li>Law enforcement or other third parties when required by law</li>
                </ul>
              </section>

              <section>
                <h2 className="text-xl font-semibold mb-3">4. Data Security</h2>
                <p className="text-secondary-600">
                  We take reasonable measures to help protect your personal information from loss, theft, 
                  misuse, and unauthorized access. All payment information is encrypted and processed through 
                  secure payment gateways.
                </p>
              </section>

              <section>
                <h2 className="text-xl font-semibold mb-3">5. Your Rights</h2>
                <p className="text-secondary-600">
                  You have the right to access, update, or delete your personal information. You can do this 
                  through your account settings or by contacting us directly.
                </p>
              </section>

              <section>
                <h2 className="text-xl font-semibold mb-3">6. Contact Us</h2>
                <p className="text-secondary-600">
                  If you have any questions about this Privacy Policy, please contact us at:
                  <br />
                  Email: privacy@shopnear.com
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

export default PrivacyPolicy;