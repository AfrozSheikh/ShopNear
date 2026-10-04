import React, { useRef } from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { StaticPageSeo } from '../components/seo/Seo';
import { ScaleIcon } from '@heroicons/react/24/outline';
import { FaStore, FaBoxOpen, FaShieldHalved } from 'react-icons/fa6';

const sections = [
  { id: 'about', title: '1. About Buyntra' },
  { id: 'seller-as-product-seller', title: '2. Seller Is the Actual Product Seller' },
  { id: 'seller-information', title: '3. Seller Information' },
  { id: 'product-information', title: '4. Product Information' },
  { id: 'product-price', title: '5. Product Price' },
  { id: 'order-placement', title: '6. Order Placement' },
  { id: 'payment', title: '7. Payment' },
  { id: 'delivery', title: '8. Delivery' },
  { id: 'return-refund', title: '9. Return, Replacement & Refund' },
  { id: 'seller-responsibilities', title: '10. Seller Responsibilities' },
  { id: 'customer-responsibilities', title: '11. Customer Responsibilities' },
  { id: 'account-security', title: '12. Account Security' },
  { id: 'reviews-ratings', title: '13. Reviews & Ratings' },
  { id: 'seller-subscription', title: '14. Buyntra Seller Subscription' },
  { id: 'intellectual-property', title: '15. Intellectual Property' },
  { id: 'user-content', title: '16. User-Generated Content' },
  { id: 'fraud', title: '17. Fraud & Misuse' },
  { id: 'data-privacy', title: '18. Data & Privacy' },
  { id: 'grievance', title: '19. Grievance Redressal' },
  { id: 'third-party', title: '20. Third-Party Services' },
  { id: 'availability', title: '21. Platform Availability' },
  { id: 'changes', title: '22. Changes to Terms' },
  { id: 'governing-law', title: '23. Governing Law' },
  { id: 'contact', title: '24. Contact' },
];

const highlights = [
  { Icon: FaStore, text: 'Buyntra is a marketplace platform — the respective local shop/seller is the actual seller of products to the customer.' },
  { Icon: FaBoxOpen, text: 'Sellers are responsible for product quality, delivery, returns and refunds. Buyntra provides the technology and marketplace services.' },
  { Icon: FaShieldHalved, text: 'Your personal data is processed as per our Privacy Policy and applicable data-protection laws.' },
];

const BulletList = ({ items }) => (
  <ul className="list-none space-y-2 text-sm text-secondary-600 mt-2">
    {items.map((item, i) => (
      <li key={i} className="flex items-start space-x-2">
        <span className="text-primary-500 mt-0.5 flex-shrink-0">{'→'}</span>
        <span>{item}</span>
      </li>
    ))}
  </ul>
);

const TermsOfService = () => {
  const sectionRefs = useRef({});

  const scrollTo = (id) => {
    sectionRefs.current[id]?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <>
      <StaticPageSeo path="/terms" />
      <div className="min-h-screen bg-secondary-50">
        {/* NAV BACK */}
        <div className="bg-white border-b border-secondary-100">
          <div className="container-custom">
            <div className="flex items-center gap-3 py-3">
              <Link to="/" className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-sm font-medium text-secondary-600 hover:bg-secondary-100 transition-all">
                {'← Home'}
              </Link>
              <Link to="/shops" className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-sm font-medium text-secondary-600 hover:bg-secondary-100 hover:text-primary-600 transition-all">
                {'Shops →'}
              </Link>
            </div>
          </div>
        </div>

        {/* Hero */}
        <section className="bg-gradient-to-br from-secondary-900 via-primary-900 to-primary-900 text-white py-10 sm:py-16">
          <div className="container-custom text-center">
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
              <div className="inline-flex items-center space-x-2 px-4 py-2 rounded-full bg-white/10 border border-white/10 text-sm text-white/70 mb-4">
                <ScaleIcon className="h-4 w-4" />
                <span>Effective: 04 April 2026 · Last Updated: 04 October 2026</span>
              </div>
              <h1 className="text-4xl md:text-5xl font-extrabold mb-3">Terms &amp; Conditions</h1>
              <p className="text-white/60 max-w-xl mx-auto">
                These Terms govern your access to and use of the Buyntra website, mobile application and related services. By using the Platform, you agree to these Terms.
              </p>
            </motion.div>
          </div>
        </section>

        <div className="container-custom py-8 sm:py-12">
          {/* Key Highlights */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="bg-amber-50 border border-amber-200 rounded-2xl p-4 sm:p-6 mb-10 max-w-4xl mx-auto"
          >
            <div className="flex items-center space-x-2 mb-4">
              <ScaleIcon className="h-5 w-5 text-amber-600" />
              <h2 className="text-base font-bold text-amber-800">Key Points at a Glance</h2>
            </div>
            <ul className="space-y-2">
              {highlights.map((h, i) => (
                <li key={i} className="flex items-start space-x-3 text-sm text-amber-800">
                  <h.Icon size={18} className="shrink-0 mt-0.5" />
                  <span>{h.text}</span>
                </li>
              ))}
            </ul>
          </motion.div>

          <div className="flex flex-col lg:flex-row gap-4 sm:gap-8 max-w-5xl mx-auto">
            {/* Sticky TOC */}
            <aside className="lg:w-1/4 shrink-0">
              <div className="bg-white rounded-2xl border border-secondary-100 shadow-sm p-3.5 sm:p-5 sticky top-32 max-h-[80vh] overflow-y-auto">
                <h3 className="text-xs font-bold text-secondary-400 uppercase tracking-widest mb-3">Contents</h3>
                <ul className="space-y-1.5">
                  {sections.map((s) => (
                    <li key={s.id}>
                      <button
                        onClick={() => scrollTo(s.id)}
                        className="text-xs text-secondary-600 hover:text-primary-600 hover:font-medium text-left w-full transition-colors leading-snug"
                      >
                        {s.title}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            </aside>

            {/* Content */}
            <div className="flex-1 bg-white rounded-2xl border border-secondary-100 shadow-sm p-4 sm:p-8 space-y-10 text-sm text-secondary-600 leading-relaxed">

              <section ref={(el) => (sectionRefs.current['about'] = el)} id="about">
                <h2 className="text-xl font-bold text-secondary-900 mb-3">1. About Buyntra</h2>
                <p className="mb-2">Buyntra is a technology-enabled hyperlocal e-commerce marketplace platform that enables customers to discover products offered by participating local shops and sellers.</p>
                <p className="mb-2">Buyntra does not ordinarily own, manufacture, stock or sell the products listed by independent sellers on the Platform. The respective participating shop/seller is the seller of the product to the customer.</p>
                <p>Buyntra primarily provides technology and marketplace services that enable customers to:</p>
                <BulletList items={[
                  'Discover nearby products and shops.',
                  'View product information.',
                  'Compare products and prices where comparison functionality is available.',
                  'View seller information.',
                  'Place orders with participating sellers.',
                  'Access seller and order information.',
                  'Communicate with sellers through available Platform functionality.',
                  'Receive order-related notifications.',
                ]} />
              </section>

              <section ref={(el) => (sectionRefs.current['seller-as-product-seller'] = el)} id="seller-as-product-seller">
                <h2 className="text-xl font-bold text-secondary-900 mb-3">2. Seller Is the Actual Product Seller</h2>
                <p className="mb-2">Products displayed on Buyntra are offered by independent participating shops/sellers. The respective seller is responsible for:</p>
                <BulletList items={[
                  'Product availability.',
                  'Product price.',
                  'Product description and specifications.',
                  'Product quality.',
                  'Product authenticity, where applicable.',
                  'Product packaging.',
                  'Applicable warranty/guarantee.',
                  'Order acceptance and fulfilment.',
                  'Delivery.',
                  'Applicable return/replacement/refund obligations.',
                  'Compliance with applicable laws relating to the product.',
                ]} />
                <p className="mt-3">Buyntra provides the technology platform and marketplace services but does not become the owner of the seller&#39;s inventory merely because that inventory is displayed on Buyntra.</p>
              </section>

              <section ref={(el) => (sectionRefs.current['seller-information'] = el)} id="seller-information">
                <h2 className="text-xl font-bold text-secondary-900 mb-3">3. Seller Information</h2>
                <p className="mb-2">Where applicable, Buyntra may display information supplied by the seller, including:</p>
                <BulletList items={[
                  'Shop/business name.',
                  'Seller name/legal name.',
                  'Business address.',
                  'Contact information.',
                  'Seller grievance officer details.',
                  'Applicable registration/tax information.',
                  'Product information.',
                  'Seller ratings/reviews.',
                  'Return/refund information.',
                  'Delivery information.',
                ]} />
                <p className="mt-3">Sellers are responsible for providing accurate and current information to Buyntra.</p>
              </section>

              <section ref={(el) => (sectionRefs.current['product-information'] = el)} id="product-information">
                <h2 className="text-xl font-bold text-secondary-900 mb-3">4. Product Information</h2>
                <p className="mb-2">Product information may include product name, images, description, specifications, price, availability, brand, country of origin (where applicable), warranty/guarantee information, return/replacement information, and seller information.</p>
                <p>The seller is responsible for the accuracy of the product information supplied to Buyntra. Inventory availability may change because the products are physically maintained by the respective local seller.</p>
              </section>

              <section ref={(el) => (sectionRefs.current['product-price'] = el)} id="product-price">
                <h2 className="text-xl font-bold text-secondary-900 mb-3">5. Product Price</h2>
                <p className="mb-2">Product prices are determined by the respective seller unless expressly stated otherwise. The seller is responsible for ensuring that the price displayed for its product is accurate. Any applicable taxes, delivery charges, platform-related charges, if any, and other charges will be displayed to the customer where applicable before the order is completed.</p>
                <p>Buyntra does not ordinarily determine or control the selling price of products offered by independent sellers.</p>
              </section>

              <section ref={(el) => (sectionRefs.current['order-placement'] = el)} id="order-placement">
                <h2 className="text-xl font-bold text-secondary-900 mb-3">6. Order Placement</h2>
                <p className="mb-2">When a customer places an order through Buyntra, the order information is transmitted to the relevant seller for fulfilment. An order is a transaction between the customer and the respective seller, facilitated through the Buyntra Platform.</p>
                <p className="mb-2">The seller may accept or reject an order where legally and operationally permissible, including situations such as:</p>
                <BulletList items={[
                  'Product becoming unavailable.',
                  'Inventory mismatch.',
                  'Incorrect product information.',
                  'Technical error.',
                  'Delivery unavailability.',
                  'Suspected fraudulent activity.',
                  'Other legitimate circumstances.',
                ]} />
                <p className="mt-3">Where an order cannot be fulfilled after payment, the applicable refund process will be followed by the seller/payment mechanism.</p>
              </section>

              <section ref={(el) => (sectionRefs.current['payment'] = el)} id="payment">
                <h2 className="text-xl font-bold text-secondary-900 mb-3">7. Payment</h2>
                <p className="mb-2">Buyntra&#39;s current marketplace model is designed so that payment for the product is made directly to the respective seller/shop through the applicable payment mechanism. Buyntra does not intend to treat the product sale amount as Buyntra&#39;s own revenue.</p>
                <p className="mb-2">Where a third-party payment service provider is used, payment processing will be subject to the applicable payment provider&#39;s terms and policies.</p>
                <p>Buyntra&#39;s principal seller revenue model is a one-time subscription/onboarding fee, and Buyntra does not charge a percentage-based commission on every product sale under the applicable seller plan.</p>
              </section>

              <section ref={(el) => (sectionRefs.current['delivery'] = el)} id="delivery">
                <h2 className="text-xl font-bold text-secondary-900 mb-3">8. Delivery</h2>
                <p className="mb-2">At present, delivery is handled by the respective seller/shop. The seller is responsible for preparing the order, packaging the product, dispatching the product, delivering the product, communicating delivery-related information, and complying with applicable delivery obligations.</p>
                <p>Delivery time may vary according to seller, product availability, customer location, seller operating hours, distance, local circumstances and other applicable factors. Buyntra may provide technology for order tracking or communication but does not currently operate its own delivery network unless expressly stated.</p>
              </section>

              <section ref={(el) => (sectionRefs.current['return-refund'] = el)} id="return-refund">
                <h2 className="text-xl font-bold text-secondary-900 mb-3">9. Return, Replacement &amp; Refund</h2>
                <p className="mb-2">The respective seller is responsible for handling applicable returns, replacements, refunds, and product-related complaints. The applicable return/refund terms should be displayed to the customer before or at the time of purchase, where required.</p>
                <p className="mb-2">Nothing in these Terms limits a consumer&#39;s rights available under applicable consumer-protection law. Buyntra may facilitate communication between the customer and seller where appropriate.</p>
                <p>For refund/return queries, contact us at <a className="text-primary-600 underline" href="mailto:contact@buyntra.in">contact@buyntra.in</a>.</p>
              </section>

              <section ref={(el) => (sectionRefs.current['seller-responsibilities'] = el)} id="seller-responsibilities">
                <h2 className="text-xl font-bold text-secondary-900 mb-3">10. Seller Responsibilities</h2>
                <p className="mb-2">Every seller using Buyntra must:</p>
                <BulletList items={[
                  'Provide accurate business information.',
                  'Provide accurate product information.',
                  'Maintain appropriate product inventory information.',
                  'Provide accurate pricing.',
                  'Honour applicable orders.',
                  'Provide applicable delivery.',
                  'Handle applicable returns/refunds.',
                  'Comply with applicable tax and regulatory requirements.',
                  'Comply with consumer-protection requirements.',
                  'Avoid counterfeit or unlawful products.',
                  'Avoid misleading representations.',
                  'Provide applicable warranty/guarantee information.',
                  'Provide grievance redressal information where required.',
                ]} />
                <p className="mt-3">Sellers may also be required to enter into a separate Seller Agreement/Seller Terms with Buyntra.</p>
              </section>

              <section ref={(el) => (sectionRefs.current['customer-responsibilities'] = el)} id="customer-responsibilities">
                <h2 className="text-xl font-bold text-secondary-900 mb-3">11. Customer Responsibilities</h2>
                <p className="mb-2">Customers must:</p>
                <BulletList items={[
                  'Provide accurate information.',
                  'Provide a valid delivery address.',
                  'Provide a valid mobile number where required.',
                  'Use the Platform lawfully.',
                  'Not place fraudulent or intentionally misleading orders.',
                  'Not misuse coupons or promotional offers.',
                  'Not attempt unauthorised access.',
                  'Not interfere with Platform security.',
                  'Not upload unlawful content.',
                  'Make valid payments for orders.',
                ]} />
              </section>

              <section ref={(el) => (sectionRefs.current['account-security'] = el)} id="account-security">
                <h2 className="text-xl font-bold text-secondary-900 mb-3">12. Account Security</h2>
                <p className="mb-2">If account creation is required, customers are responsible for maintaining the confidentiality of their login information. Customers must immediately notify Buyntra if they suspect unauthorised access to their account.</p>
                <p>Buyntra may take reasonable security measures to protect accounts and Platform systems.</p>
              </section>

              <section ref={(el) => (sectionRefs.current['reviews-ratings'] = el)} id="reviews-ratings">
                <h2 className="text-xl font-bold text-secondary-900 mb-3">13. Reviews &amp; Ratings</h2>
                <p className="mb-2">Where Buyntra permits ratings or reviews, users must provide genuine and lawful feedback. Users must not create fake reviews, manipulate ratings, post misleading information, impersonate another customer, or upload unlawful or abusive content.</p>
                <p>Buyntra may remove content that violates applicable law or Platform policies.</p>
              </section>

              <section ref={(el) => (sectionRefs.current['seller-subscription'] = el)} id="seller-subscription">
                <h2 className="text-xl font-bold text-secondary-900 mb-3">14. Buyntra Seller Subscription</h2>
                <p className="mb-2">Buyntra may provide seller access to its Platform through a one-time subscription/onboarding fee. The applicable subscription may provide services such as shop listing, seller dashboard, product/inventory listing, marketplace visibility, order-management tools, platform support, and other services included in the selected seller plan.</p>
                <p>The exact features and fee applicable to a seller will be communicated before subscription. Unless expressly stated otherwise in a seller plan, Buyntra does not charge a percentage commission on every product sale.</p>
              </section>

              <section ref={(el) => (sectionRefs.current['intellectual-property'] = el)} id="intellectual-property">
                <h2 className="text-xl font-bold text-secondary-900 mb-3">15. Intellectual Property</h2>
                <p className="mb-2">The Buyntra name, logo, software, website design, user interface, graphics, text and other Platform materials are owned by or licensed to Buyntra unless otherwise stated. No person may reproduce, modify, distribute or commercially exploit Buyntra&#39;s intellectual property without permission.</p>
                <p>Seller trademarks, logos and product content remain the property of their respective owners.</p>
              </section>

              <section ref={(el) => (sectionRefs.current['user-content'] = el)} id="user-content">
                <h2 className="text-xl font-bold text-secondary-900 mb-3">16. User-Generated Content</h2>
                <p className="mb-2">Where users upload content, including reviews, photographs or feedback, the user must have the necessary rights to provide such content. Users must not upload content that violates another person&#39;s rights, is unlawful, defamatory, fraudulent, contains malicious code, or infringes intellectual property rights.</p>
              </section>

              <section ref={(el) => (sectionRefs.current['fraud'] = el)} id="fraud">
                <h2 className="text-xl font-bold text-secondary-900 mb-3">17. Fraud &amp; Misuse</h2>
                <p>Buyntra may investigate suspicious activity and may restrict accounts, listings or orders where reasonably necessary to prevent fraud, protect users, protect sellers, protect Platform security, comply with law, and prevent misuse of Platform services.</p>
              </section>

              <section ref={(el) => (sectionRefs.current['data-privacy'] = el)} id="data-privacy">
                <h2 className="text-xl font-bold text-secondary-900 mb-3">18. Data &amp; Privacy</h2>
                <p className="mb-2">Buyntra processes personal data in accordance with its <Link to="/privacy" className="text-primary-600 underline">Privacy Policy</Link>. The Privacy Policy explains what personal data is collected, why it is collected, how it is used, with whom it may be shared, data retention, user rights, and grievance mechanisms.</p>
                <p>Buyntra will process personal data in accordance with applicable data-protection laws.</p>
              </section>

              <section ref={(el) => (sectionRefs.current['grievance'] = el)} id="grievance">
                <h2 className="text-xl font-bold text-secondary-900 mb-3">19. Grievance Redressal</h2>
                <p className="mb-3">Buyntra will provide an appropriate grievance mechanism. Customers may contact Buyntra for Platform-related complaints. For product-specific complaints, the relevant seller&#39;s grievance details may also be displayed on the Platform.</p>
                <div className="bg-secondary-50 border border-secondary-100 rounded-xl p-4 space-y-1 text-sm">
                  <p className="font-bold text-secondary-800 mb-2">Buyntra Grievance Officer</p>
                  <p>Email: <a className="text-primary-600 underline" href="mailto:contact@buyntra.in">contact@buyntra.in</a></p>
                  <p>Phone: <a className="text-primary-600 underline" href="tel:9075588610">9075588610</a></p>
                  <p>Address: Chhatrapati Sambhajinagar, Maharashtra, India</p>
                  <p>Website: <a className="text-primary-600 underline" href="https://www.buyntra.in" target="_blank" rel="noopener noreferrer">www.buyntra.in</a></p>
                </div>
              </section>

              <section ref={(el) => (sectionRefs.current['third-party'] = el)} id="third-party">
                <h2 className="text-xl font-bold text-secondary-900 mb-3">20. Third-Party Services</h2>
                <p>Buyntra may use third-party service providers for payment processing, hosting, cloud services, SMS/OTP, email, analytics, security, customer communication and other technical services. Third-party services may be governed by their own terms and privacy policies.</p>
              </section>

              <section ref={(el) => (sectionRefs.current['availability'] = el)} id="availability">
                <h2 className="text-xl font-bold text-secondary-900 mb-3">21. Platform Availability</h2>
                <p>Buyntra aims to maintain reliable Platform availability but does not guarantee uninterrupted operation. Temporary interruptions may occur due to maintenance, technical failures, network problems, cybersecurity incidents, third-party service interruptions, or force majeure events.</p>
              </section>

              <section ref={(el) => (sectionRefs.current['changes'] = el)} id="changes">
                <h2 className="text-xl font-bold text-secondary-900 mb-3">22. Changes to Terms</h2>
                <p>Buyntra may update these Terms from time to time. The revised version will be published on the Platform with an updated &#34;Last Updated&#34; date. Where required by applicable law, appropriate notice or consent will be obtained. Continued use after changes constitutes acceptance.</p>
              </section>

              <section ref={(el) => (sectionRefs.current['governing-law'] = el)} id="governing-law">
                <h2 className="text-xl font-bold text-secondary-900 mb-3">23. Governing Law</h2>
                <p>These Terms shall be governed by the laws of India. Nothing in these Terms is intended to restrict rights available to consumers under applicable Indian consumer-protection laws.</p>
              </section>

              <section ref={(el) => (sectionRefs.current['contact'] = el)} id="contact">
                <h2 className="text-xl font-bold text-secondary-900 mb-3">24. Contact</h2>
                <div className="bg-secondary-50 border border-secondary-100 rounded-xl p-4 space-y-1 text-sm">
                  <p className="font-bold text-secondary-800 mb-2">BUYNTRA</p>
                  <p>Website: <a className="text-primary-600 underline" href="https://www.buyntra.in" target="_blank" rel="noopener noreferrer">www.buyntra.in</a></p>
                  <p>Email: <a className="text-primary-600 underline" href="mailto:contact@buyntra.in">contact@buyntra.in</a></p>
                  <p>Phone: <a className="text-primary-600 underline" href="tel:9075588610">9075588610</a></p>
                  <p>Registered Office: Chhatrapati Sambhajinagar, Maharashtra, India</p>
                </div>
                <p className="mt-4 text-xs text-secondary-400 italic">For order-related communication, please include your order ID wherever applicable.</p>
                <p className="mt-3 text-xs text-secondary-500 font-medium">By using the Buyntra Platform, you acknowledge that you have read and understood these Terms &amp; Conditions.</p>
              </section>

            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default TermsOfService;