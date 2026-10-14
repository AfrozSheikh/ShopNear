import React, { useRef } from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { StaticPageSeo } from '../components/seo/Seo';
import { ShieldCheckIcon } from '@heroicons/react/24/outline';
import { FaShieldHalved, FaLock, FaUserShield } from 'react-icons/fa6';

const sections = [
  { id: 'who', title: '1. Who Is Buyntra?' },
  { id: 'data-collected', title: '2. What Personal Data May We Collect?' },
  { id: 'why', title: '3. Why Do We Process Your Personal Data?' },
  { id: 'dpdp-notice', title: '4. DPDP Notice' },
  { id: 'consent', title: '5. Consent' },
  { id: 'sharing-sellers', title: '6. Data Sharing with Sellers' },
  { id: 'sharing-providers', title: '7. Data Sharing with Service Providers' },
  { id: 'payment-data', title: '8. Payment Data' },
  { id: 'cookies', title: '9. Cookies & Similar Technologies' },
  { id: 'marketing', title: '10. Marketing Communications' },
  { id: 'security', title: '11. Data Security' },
  { id: 'breach', title: '12. Personal Data Breach' },
  { id: 'retention', title: '13. Data Retention' },
  { id: 'rights', title: '14. Your Rights' },
  { id: 'exercise-rights', title: '15. How to Exercise Your Rights' },
  { id: 'children', title: '16. Children\'s Data' },
  { id: 'seller-access', title: '17. Seller Access to Customer Data' },
  { id: 'third-party', title: '18. Third-Party Services & Links' },
  { id: 'transfers', title: '19. Data Transfers' },
  { id: 'changes', title: '20. Changes to This Privacy Policy' },
  { id: 'grievance', title: '21. Privacy Grievance' },
  { id: 'contact', title: '22. Contact Us' },
  { id: 'acceptance', title: '23. Acceptance' },
];

const highlights = [
  { Icon: FaShieldHalved, text: 'This Privacy Policy is intended to operate in accordance with applicable Indian data-protection laws, including the Digital Personal Data Protection Act, 2023 (DPDP Act).' },
  { Icon: FaLock, text: 'Buyntra does not intentionally collect or store prohibited card credentials. Payments processed through authorised third-party payment providers.' },
  { Icon: FaUserShield, text: 'You have rights to access, correct, erase your data and withdraw consent. Contact our Privacy Grievance team at contact@buyntra.in.' },
];

const BulletList = ({ items }) => (
  <ul className="list-none space-y-1.5 text-sm text-secondary-600 mt-2">
    {items.map((item, i) => (
      <li key={i} className="flex items-start space-x-2">
        <span className="text-primary-500 mt-0.5 flex-shrink-0">{'→'}</span>
        <span>{item}</span>
      </li>
    ))}
  </ul>
);

const SubSection = ({ title, items }) => (
  <div className="mt-4">
    <p className="font-semibold text-secondary-800 text-sm mb-1">{title}</p>
    <BulletList items={items} />
  </div>
);

const PrivacyPolicy = () => {
  const sectionRefs = useRef({});

  const scrollTo = (id) => {
    sectionRefs.current[id]?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <>
      <StaticPageSeo path="/privacy" />
      <div className="min-h-screen bg-secondary-50">
        {/* NAV BACK */}
        <div className="bg-white border-b border-secondary-100">
          <div className="container-custom">
            <div className="flex items-center gap-3 py-3">
              <Link to="/" className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-sm font-medium text-secondary-600 hover:bg-secondary-100 transition-all">
                {'← Home'}
              </Link>
              <Link to="/terms" className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-sm font-medium text-secondary-600 hover:bg-secondary-100 hover:text-primary-600 transition-all">
                {'Terms →'}
              </Link>
            </div>
          </div>
        </div>

        {/* Hero */}
        <section className="bg-gradient-to-br from-secondary-900 via-primary-900 to-primary-900 text-white py-10 sm:py-16">
          <div className="container-custom text-center">
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
              <div className="inline-flex items-center space-x-2 px-4 py-2 rounded-full bg-white/10 border border-white/10 text-sm text-white/70 mb-4">
                <ShieldCheckIcon className="h-4 w-4" />
                <span>Effective Date: 04 October 2026 · Last Updated: 04 October 2026</span>
              </div>
              <h1 className="text-4xl md:text-5xl font-extrabold mb-3">Privacy Policy</h1>
              <p className="text-white/60 max-w-xl mx-auto">
                Buyntra respects the privacy of individuals who use our website, mobile application and related services. This Policy explains how we collect, use, store, share and protect personal data.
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
              <ShieldCheckIcon className="h-5 w-5 text-amber-600" />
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

              {/* 1 */}
              <section ref={(el) => (sectionRefs.current['who'] = el)} id="who">
                <h2 className="text-xl font-bold text-secondary-900 mb-3">1. Who Is Buyntra?</h2>
                <p className="mb-2">Buyntra operates a hyperlocal e-commerce marketplace platform connecting customers with participating local shops and sellers.</p>
                <p className="mb-2">For personal data processing undertaken by Buyntra for its own Platform operations, Buyntra may act as the applicable Data Fiduciary under the DPDP framework, depending on the specific processing activity.</p>
                <div className="bg-secondary-50 border border-secondary-100 rounded-xl p-4 space-y-1 text-sm mt-3">
                  <p className="font-bold text-secondary-800 mb-1">BUYNTRA</p>
                  <p>🌐 Website: <Link className="text-primary-600 underline" to="/">www.buyntra.in</Link></p>
                  <p>📧 Email: <a className="text-primary-600 underline" href="mailto:contact@buyntra.in">contact@buyntra.in</a></p>
                  <p>📞 Phone: <a className="text-primary-600 underline" href="tel:9075588610">9075588610</a></p>
                  <p>📍 Address: Chhatrapati Sambhajinagar, Maharashtra, India</p>
                </div>
              </section>

              {/* 2 */}
              <section ref={(el) => (sectionRefs.current['data-collected'] = el)} id="data-collected">
                <h2 className="text-xl font-bold text-secondary-900 mb-3">2. What Personal Data May We Collect?</h2>
                <p className="mb-2">Depending on how you use Buyntra, we may collect the following information.</p>

                <SubSection title="A. Account Information" items={[
                  'Name.',
                  'Mobile number.',
                  'Email address.',
                  'Login credentials or authentication information.',
                  'Account preferences.',
                ]} />

                <SubSection title="B. Order Information" items={[
                  'Order ID.',
                  'Products ordered.',
                  'Seller/shop.',
                  'Order amount.',
                  'Order date/time.',
                  'Delivery address.',
                  'Order status.',
                  'Cancellation information.',
                  'Return/refund information.',
                ]} />

                <SubSection title="C. Delivery Information" items={[
                  'Name.',
                  'Mobile number.',
                  'Delivery address.',
                  'Locality/city.',
                  'Delivery instructions.',
                ]} />

                <SubSection title="D. Payment-Related Information" items={[
                  'Transaction ID.',
                  'Payment status.',
                  'Amount.',
                  'Payment method.',
                  'Refund status.',
                ]} />
                <p className="mt-2 text-xs text-secondary-500 italic">Buyntra does not intend to store complete card credentials where the payment is processed through an authorised third-party payment provider.</p>

                <SubSection title="E. Device and Technical Information" items={[
                  'IP address.',
                  'Browser type.',
                  'Device type.',
                  'Operating system.',
                  'App version.',
                  'Device identifiers where applicable.',
                  'Login/activity information.',
                  'Technical logs.',
                ]} />

                <SubSection title="F. Location Information" items={[
                  'Identify nearby shops.',
                  'Show nearby products.',
                  'Improve local search.',
                  'Provide location-relevant services.',
                ]} />
                <p className="mt-2 text-xs text-secondary-500">You may manage location permissions through your device settings.</p>
              </section>

              {/* 3 */}
              <section ref={(el) => (sectionRefs.current['why'] = el)} id="why">
                <h2 className="text-xl font-bold text-secondary-900 mb-3">3. Why Do We Process Your Personal Data?</h2>
                <p className="mb-2">Buyntra may process personal data for specific purposes such as:</p>

                <SubSection title="Account and Platform" items={[
                  'Creating and managing accounts.',
                  'Authentication.',
                  'Providing Platform functionality.',
                ]} />
                <SubSection title="Shopping" items={[
                  'Showing products.',
                  'Showing nearby shops.',
                  'Providing product availability information.',
                  'Facilitating orders.',
                ]} />
                <SubSection title="Order Fulfilment" items={[
                  'Sending order information to the relevant seller.',
                  'Enabling the seller to prepare and deliver the order.',
                  'Providing order status updates.',
                  'Handling customer support.',
                ]} />
                <SubSection title="Payments" items={[
                  'Enabling or facilitating payment through applicable payment service providers.',
                  'Confirming transaction status.',
                  'Supporting cancellation/refund processes where applicable.',
                ]} />
                <SubSection title="Customer Support" items={[
                  'Responding to questions.',
                  'Handling complaints.',
                  'Resolving Platform issues.',
                  'Communicating with sellers regarding orders.',
                ]} />
                <SubSection title="Safety and Security" items={[
                  'Preventing fraud.',
                  'Detecting misuse.',
                  'Protecting Platform security.',
                  'Investigating suspicious activity.',
                ]} />
                <SubSection title="Legal Compliance" items={[
                  'Complying with applicable laws.',
                  'Responding to lawful requests.',
                  'Maintaining legally required records.',
                  'Resolving disputes.',
                ]} />
                <SubSection title="Product and Platform Improvement" items={[
                  'Understanding Platform usage.',
                  'Improving search and functionality.',
                  'Improving user experience.',
                  'Analysing technical performance.',
                ]} />
              </section>

              {/* 4 */}
              <section ref={(el) => (sectionRefs.current['dpdp-notice'] = el)} id="dpdp-notice">
                <h2 className="text-xl font-bold text-secondary-900 mb-3">4. DPDP Notice</h2>
                <p className="mb-2">Where consent is the applicable legal basis for processing, Buyntra will provide information in clear and understandable language about:</p>
                <BulletList items={[
                  'The personal data being collected.',
                  'The specific purpose for collecting it.',
                  'The service or functionality enabled by that processing.',
                  'How the user may withdraw consent.',
                  'How the user may exercise applicable rights.',
                  'How the user may raise a grievance.',
                ]} />
                <p className="mt-3">The DPDP Rules, 2025 require the notice to be clear, standalone and understandable, including an itemised description of personal data and the specific purposes for processing.</p>
              </section>

              {/* 5 */}
              <section ref={(el) => (sectionRefs.current['consent'] = el)} id="consent">
                <h2 className="text-xl font-bold text-secondary-900 mb-3">5. Consent</h2>
                <p className="mb-2">Where processing is based on consent, Buyntra will seek consent in accordance with applicable law. Consent should be:</p>
                <BulletList items={[
                  'Free.',
                  'Specific.',
                  'Informed.',
                  'Unambiguous.',
                  'Capable of being withdrawn.',
                ]} />
                <p className="mt-3">Withdrawal of consent may affect the availability of certain Platform features where the data is necessary for providing those features.</p>
              </section>

              {/* 6 */}
              <section ref={(el) => (sectionRefs.current['sharing-sellers'] = el)} id="sharing-sellers">
                <h2 className="text-xl font-bold text-secondary-900 mb-3">6. Data Sharing with Sellers</h2>
                <p className="mb-2">Buyntra operates a marketplace connecting customers with independent sellers. Therefore, certain customer information may need to be shared with the relevant seller to fulfil an order. This may include:</p>
                <BulletList items={[
                  'Customer name.',
                  'Contact number.',
                  'Delivery address.',
                  'Product/order information.',
                  'Delivery instructions.',
                  'Relevant return information.',
                ]} />
                <p className="mt-3">This sharing is necessary to enable the seller to process and fulfil the customer&#39;s order. Sellers are expected to handle customer information responsibly and only for legitimate purposes connected with the transaction and applicable law.</p>
              </section>

              {/* 7 */}
              <section ref={(el) => (sectionRefs.current['sharing-providers'] = el)} id="sharing-providers">
                <h2 className="text-xl font-bold text-secondary-900 mb-3">7. Data Sharing with Service Providers</h2>
                <p className="mb-2">Buyntra may use service providers for:</p>
                <BulletList items={[
                  'Hosting.',
                  'Cloud infrastructure.',
                  'Payment processing.',
                  'SMS/OTP.',
                  'Email.',
                  'Customer support.',
                  'Analytics.',
                  'Security.',
                  'Fraud prevention.',
                  'Software infrastructure.',
                  'Communication.',
                ]} />
                <p className="mt-3">Personal data may be shared with such providers only to the extent reasonably required for the relevant service and subject to applicable contractual/legal safeguards.</p>
              </section>

              {/* 8 */}
              <section ref={(el) => (sectionRefs.current['payment-data'] = el)} id="payment-data">
                <h2 className="text-xl font-bold text-secondary-900 mb-3">8. Payment Data</h2>
                <p className="mb-2">Buyntra may integrate third-party payment providers. The payment provider may process payment credentials and transaction information directly. Buyntra may receive limited information such as:</p>
                <BulletList items={[
                  'Transaction/reference number.',
                  'Payment status.',
                  'Amount.',
                  'Payment method.',
                  'Refund status.',
                ]} />
                <p className="mt-3">Buyntra will not intentionally collect or store prohibited card credentials. Applicable RBI directions restrict storage of actual card data by entities in the payment chain other than permitted entities such as card issuers/networks.</p>
              </section>

              {/* 9 */}
              <section ref={(el) => (sectionRefs.current['cookies'] = el)} id="cookies">
                <h2 className="text-xl font-bold text-secondary-900 mb-3">9. Cookies &amp; Similar Technologies</h2>
                <p className="mb-2">Buyntra may use cookies and similar technologies for:</p>
                <BulletList items={[
                  'Login/session management.',
                  'Security.',
                  'Preferences.',
                  'Website functionality.',
                  'Analytics.',
                  'Performance improvement.',
                ]} />
                <p className="mt-3">Where consent is legally required, Buyntra will seek the appropriate consent. Users may manage cookies through browser/device settings.</p>
              </section>

              {/* 10 */}
              <section ref={(el) => (sectionRefs.current['marketing'] = el)} id="marketing">
                <h2 className="text-xl font-bold text-secondary-900 mb-3">10. Marketing Communications</h2>
                <p className="mb-2">Buyntra may send communications regarding new features, offers, discounts, local shops, products, campaigns, and platform updates. Where required, marketing communications will be based on appropriate consent or another lawful basis.</p>
                <p className="mb-2">Users may withdraw marketing consent or opt out through the available mechanism. Service communications such as order confirmation, payment confirmation, security alerts, and account notices may continue where necessary for providing the service or complying with law.</p>
              </section>

              {/* 11 */}
              <section ref={(el) => (sectionRefs.current['security'] = el)} id="security">
                <h2 className="text-xl font-bold text-secondary-900 mb-3">11. Data Security</h2>
                <p className="mb-2">Buyntra will implement reasonable technical and organisational measures appropriate to protect personal data against unauthorised access, accidental loss, destruction, unauthorised disclosure, misuse, and alteration. Security measures may include:</p>
                <BulletList items={[
                  'Access controls.',
                  'Authentication.',
                  'Encryption where appropriate.',
                  'Logging.',
                  'Monitoring.',
                  'Security testing.',
                  'Internal controls.',
                ]} />
                <p className="mt-3">No online system can be guaranteed to be completely secure.</p>
              </section>

              {/* 12 */}
              <section ref={(el) => (sectionRefs.current['breach'] = el)} id="breach">
                <h2 className="text-xl font-bold text-secondary-900 mb-3">12. Personal Data Breach</h2>
                <p>If a personal-data breach occurs, Buyntra will handle the incident in accordance with applicable legal requirements, including applicable obligations relating to notification and remedial measures. Where notification is required, Buyntra will use the communication method prescribed or permitted under applicable law.</p>
              </section>

              {/* 13 */}
              <section ref={(el) => (sectionRefs.current['retention'] = el)} id="retention">
                <h2 className="text-xl font-bold text-secondary-900 mb-3">13. Data Retention</h2>
                <p className="mb-2">Buyntra will retain personal data only for as long as reasonably necessary for the relevant purpose or as required/permitted by applicable law. Retention may be necessary for:</p>
                <BulletList items={[
                  'Account management.',
                  'Order history.',
                  'Customer support.',
                  'Refund/return records.',
                  'Accounting.',
                  'Tax requirements.',
                  'Fraud prevention.',
                  'Dispute resolution.',
                  'Legal compliance.',
                  'Security.',
                ]} />
                <p className="mt-3">When personal data is no longer required, Buyntra may delete, anonymise or otherwise appropriately dispose of it, subject to applicable legal requirements.</p>
              </section>

              {/* 14 */}
              <section ref={(el) => (sectionRefs.current['rights'] = el)} id="rights">
                <h2 className="text-xl font-bold text-secondary-900 mb-3">14. Your Rights</h2>
                <p className="mb-3">Subject to the <a className="text-primary-600 underline" href="https://www.meity.gov.in/data-protection-framework" target="_blank" rel="noopener noreferrer">Digital Personal Data Protection Act, 2023</a> and applicable rules, a Data Principal may have rights including:</p>
                <div className="space-y-3">
                  {[
                    { right: 'Right to access information', desc: 'You may request information regarding personal data processing as provided by applicable law.' },
                    { right: 'Right to correction', desc: 'You may request correction of inaccurate or incomplete personal data.' },
                    { right: 'Right to erasure', desc: 'You may request erasure of personal data where applicable and subject to legal requirements.' },
                    { right: 'Right to withdraw consent', desc: 'Where processing is based on consent, you may withdraw that consent.' },
                    { right: 'Right to grievance redressal', desc: 'You may raise a grievance regarding processing of your personal data.' },
                    { right: 'Right to nominate', desc: 'Where applicable under the DPDP framework, you may exercise the right to nominate another individual in accordance with the applicable procedure.' },
                  ].map((r, i) => (
                    <div key={i} className="bg-secondary-50 border border-secondary-100 rounded-lg p-3">
                      <p className="font-semibold text-secondary-800 text-sm">{r.right}</p>
                      <p className="text-secondary-600 text-sm mt-1">{r.desc}</p>
                    </div>
                  ))}
                </div>
                <p className="mt-3">Requests will be handled in accordance with applicable law.</p>
              </section>

              {/* 15 */}
              <section ref={(el) => (sectionRefs.current['exercise-rights'] = el)} id="exercise-rights">
                <h2 className="text-xl font-bold text-secondary-900 mb-3">15. How to Exercise Your Rights</h2>
                <p className="mb-3">You may contact our Privacy/Data Grievance team:</p>
                <div className="bg-secondary-50 border border-secondary-100 rounded-xl p-4 space-y-1 text-sm">
                  <p className="font-bold text-secondary-800 mb-2">Buyntra Privacy Contact</p>
                  <p>📧 Email: <a className="text-primary-600 underline" href="mailto:contact@buyntra.in">contact@buyntra.in</a></p>
                  <p>📞 Phone: <a className="text-primary-600 underline" href="tel:9075588610">9075588610</a></p>
                  <p>📍 Address: Chhatrapati Sambhajinagar, Maharashtra, India</p>
                </div>
                <p className="mt-3">When submitting a request, you may be asked for reasonable information necessary to verify your identity and process the request.</p>
              </section>

              {/* 16 */}
              <section ref={(el) => (sectionRefs.current['children'] = el)} id="children">
                <h2 className="text-xl font-bold text-secondary-900 mb-3">16. Children&#39;s Data</h2>
                <p className="mb-2">Under the DPDP Act, a child means an individual who has not completed 18 years of age. Buyntra will handle children&#39;s personal data in accordance with applicable legal requirements. Where applicable, Buyntra will implement required parental consent and restrictions concerning children&#39;s data. Buyntra will not knowingly undertake processing prohibited by applicable law.</p>
              </section>

              {/* 17 */}
              <section ref={(el) => (sectionRefs.current['seller-access'] = el)} id="seller-access">
                <h2 className="text-xl font-bold text-secondary-900 mb-3">17. Seller Access to Customer Data</h2>
                <p className="mb-2">A seller may receive customer information necessary to fulfil a transaction. For example: Customer places order → Seller receives required order information → Seller delivers product.</p>
                <p className="mb-2">Seller access should be limited to information reasonably required for:</p>
                <BulletList items={[
                  'Order fulfilment.',
                  'Delivery.',
                  'Customer communication relating to the order.',
                  'Return/replacement/refund.',
                  'Legal obligations.',
                ]} />
                <p className="mt-3">Sellers must not use customer information for unrelated purposes or unauthorised marketing.</p>
              </section>

              {/* 18 */}
              <section ref={(el) => (sectionRefs.current['third-party'] = el)} id="third-party">
                <h2 className="text-xl font-bold text-secondary-900 mb-3">18. Third-Party Services &amp; Links</h2>
                <p className="mb-2">Buyntra may contain links or integrations to third-party services. Third-party services may have separate privacy policies and terms. Buyntra is not responsible for privacy practices of third parties outside Buyntra&#39;s control.</p>
              </section>

              {/* 19 */}
              <section ref={(el) => (sectionRefs.current['transfers'] = el)} id="transfers">
                <h2 className="text-xl font-bold text-secondary-900 mb-3">19. Data Transfers</h2>
                <p>Where personal data is transferred, stored or processed outside India through service providers, Buyntra will comply with applicable requirements under Indian law and any restrictions/conditions notified by the Central Government.</p>
              </section>

              {/* 20 */}
              <section ref={(el) => (sectionRefs.current['changes'] = el)} id="changes">
                <h2 className="text-xl font-bold text-secondary-900 mb-3">20. Changes to This Privacy Policy</h2>
                <p className="mb-2">Buyntra may update this Privacy Policy when our services change, our data-processing practices change, technology changes, or legal requirements change. The latest version will be published on the Platform with the applicable effective date. Where required by law, Buyntra will provide appropriate notice or obtain consent.</p>
              </section>

              {/* 21 */}
              <section ref={(el) => (sectionRefs.current['grievance'] = el)} id="grievance">
                <h2 className="text-xl font-bold text-secondary-900 mb-3">21. Privacy Grievance</h2>
                <p className="mb-3">For privacy or personal-data concerns, please contact:</p>
                <div className="bg-secondary-50 border border-secondary-100 rounded-xl p-4 space-y-1 text-sm">
                  <p className="font-bold text-secondary-800 mb-2">Buyntra Privacy Grievance Contact</p>
                  <p>📧 Email: <a className="text-primary-600 underline" href="mailto:contact@buyntra.in">contact@buyntra.in</a></p>
                  <p>📞 Phone: <a className="text-primary-600 underline" href="tel:9075588610">9075588610</a></p>
                  <p>📍 Address: Chhatrapati Sambhajinagar, Maharashtra, India</p>
                </div>
                <p className="mt-3">We will handle grievances in accordance with applicable law.</p>
              </section>

              {/* 22 */}
              <section ref={(el) => (sectionRefs.current['contact'] = el)} id="contact">
                <h2 className="text-xl font-bold text-secondary-900 mb-3">22. Contact Us</h2>
                <div className="bg-secondary-50 border border-secondary-100 rounded-xl p-4 space-y-1 text-sm">
                  <p className="font-bold text-secondary-800 mb-2">BUYNTRA</p>
                  <p>🌐 Website: <Link className="text-primary-600 underline" to="/">www.buyntra.in</Link></p>
                  <p>📧 Email: <a className="text-primary-600 underline" href="mailto:contact@buyntra.in">contact@buyntra.in</a></p>
                  <p>📞 Phone: <a className="text-primary-600 underline" href="tel:9075588610">9075588610</a></p>
                  <p>📍 Registered Office: Chhatrapati Sambhajinagar, Maharashtra, India</p>
                </div>
              </section>

              {/* 23 */}
              <section ref={(el) => (sectionRefs.current['acceptance'] = el)} id="acceptance">
                <h2 className="text-xl font-bold text-secondary-900 mb-3">23. Acceptance</h2>
                <p className="mb-2">By using the Buyntra Platform, you acknowledge that you have read this Privacy Policy.</p>
                <p className="text-xs text-secondary-500 italic">Where consent is required for a particular processing activity, Buyntra will obtain consent through the applicable consent mechanism rather than treating this Privacy Policy alone as blanket consent.</p>
              </section>

            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default PrivacyPolicy;