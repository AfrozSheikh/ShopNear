/**
 * Single source for FAQ answers shown on the site. The FAQ page lists them all;
 * the Contact page shows a few by id. Keeping one copy stops the two pages from
 * drifting apart (they previously gave different answers to the same question).
 *
 * Answers describe how the app actually behaves — check the code before editing
 * one, and record the review in content-registry.json. Answers marked
 * `reviewNote` state something the code does not confirm and need a decision
 * from the business before they can be considered current.
 *
 * Optional per item: `link` (internal { to, label }) and `external`
 * ({ href, label }, https only — rendered by ExternalLink).
 */

export const FAQ_CATEGORIES = [
  { id: 'general', label: 'General' },
  { id: 'customers', label: 'For Customers' },
  { id: 'shop-owners', label: 'For Shop Owners' },
  { id: 'orders', label: 'Orders & Payments' },
  { id: 'delivery', label: 'Delivery & Pickup' },
  { id: 'account', label: 'Account' },
];

export const FAQS = [
  // ── General ──
  {
    id: 'what-is-buyntra',
    category: 'general',
    q: 'What is Buyntra?',
    a: 'Buyntra connects customers with offline shops — so you can discover nearby stores, check real-time stock, and order online or visit in person.',
  },
  {
    id: 'free-for-customers',
    category: 'general',
    q: 'Is Buyntra free for customers?',
    a: 'Completely free. There are no platform fees or subscriptions for customers — you pay the item prices, tax, and the shop\'s delivery charge if you choose delivery.',
  },
  {
    id: 'cities',
    category: 'general',
    q: 'Which cities is Buyntra live in?',
    a: 'Buyntra is available wherever partner shops have joined. Share your location to see shops near you.',
  },
  {
    id: 'shop-verification',
    category: 'general',
    q: 'How are shops verified?',
    a: 'Our team reviews each new shop\'s details and the owner\'s ID document before the shop is approved — usually within 24–48 hours.',
    link: { to: '/shops', label: 'Browse verified shops near you' },
    reviewNote: 'The 24–48 hour turnaround is a service commitment, not something the code enforces.',
  },

  // ── For customers ──
  {
    id: 'find-shops',
    category: 'customers',
    q: 'How do I find shops near me?',
    a: 'Allow location access and Buyntra shows verified shops near you. You can also type an area, city or pincode to set your location yourself.',
    link: { to: '/shops', label: 'Browse shops near you' },
  },
  {
    id: 'check-stock',
    category: 'customers',
    q: 'Can I check stock before visiting?',
    a: 'Yes! Every product shows real-time inventory from the shop.',
    link: { to: '/products', label: 'See products in stock nearby' },
  },
  {
    id: 'browse-without-account',
    category: 'customers',
    q: 'Do I need an account to browse?',
    a: 'You can browse shops and products freely. An account is needed only to place orders.',
  },
  {
    id: 'order-from-multiple-shops',
    category: 'customers',
    q: 'Can I order from multiple shops?',
    a: 'Yes, but each order is placed with one shop, since each shop manages its own stock and delivery. Your cart holds items from one shop at a time.',
  },

  // ── For shop owners ──
  {
    id: 'register-shop',
    category: 'shop-owners',
    q: 'How do I register my shop?',
    a: 'Click "Sell on Buyntra", fill in your shop details and upload a government ID. Verification usually takes 24–48 hours.',
    link: { to: '/sell', label: 'Sell on Buyntra' },
    reviewNote: 'The 24–48 hour turnaround is a service commitment, not something the code enforces.',
  },
  {
    id: 'documents-required',
    category: 'shop-owners',
    q: 'What documents are required?',
    a: 'A government ID (an image or PDF) is required. Your GST number and shop photos are optional.',
    external: { href: 'https://www.gst.gov.in/', label: 'Official GST portal' },
  },
  {
    id: 'commission',
    category: 'shop-owners',
    q: 'What commission does Buyntra charge?',
    a: 'A transparent 5–10% commission only on successful orders. No monthly fees, ever.',
    link: { to: '/terms', label: 'Read the commission terms' },
    reviewNote: 'The code charges one platform-wide rate (PLATFORM_COMMISSION_PERCENT, currently 0) on online payments only; there are no per-category rates. Confirm the intended pricing, then align this answer, the Terms and the Sell page.',
  },
  {
    id: 'multiple-shops',
    category: 'shop-owners',
    q: 'Can I have multiple shops?',
    a: 'Yes — one account can manage multiple shop listings from the seller dashboard.',
  },

  // ── Orders & payments ──
  {
    id: 'place-order',
    category: 'orders',
    q: 'How do I place an order?',
    a: 'Add items to your cart, go to checkout, choose delivery or store pickup and a payment method, then confirm. The shop is notified straight away.',
  },
  {
    id: 'track-order',
    category: 'orders',
    q: 'How do I track my order?',
    a: 'Open My Orders. Each order shows its current status — requested, accepted, being prepared, ready for pickup or out for delivery, and completed.',
  },
  {
    id: 'payment-methods',
    category: 'orders',
    q: 'What payment methods are accepted?',
    a: 'UPI, credit/debit cards and net banking through Razorpay, or Cash on Delivery. Customers with an approved credit account at a shop can also choose Pay Later.',
  },
  {
    id: 'cancel-order',
    category: 'orders',
    q: 'Can I cancel my order?',
    a: 'Yes, until it is ready. You can cancel from the order page while it is requested, accepted or being prepared. Once it is ready for pickup or out for delivery, contact the shop.',
  },
  {
    id: 'refunds',
    category: 'orders',
    q: 'How do refunds work?',
    a: 'Online payments are refunded automatically when a shop rejects your order or you cancel it. For anything else, contact our support team.',
    link: { to: '/shipping-returns', label: 'Read the refunds policy' },
  },

  // ── Delivery & pickup ──
  {
    id: 'how-delivery-works',
    category: 'delivery',
    q: 'How does delivery work?',
    a: 'Each shop decides whether it delivers, how far it delivers and what it charges. If your address is outside a shop\'s delivery area, choose store pickup instead. Delivery times depend on the shop and your distance.',
    link: { to: '/shipping-returns', label: 'Delivery and returns policy' },
  },
  {
    id: 'pickup',
    category: 'delivery',
    q: 'Can I pick up my order?',
    a: 'Yes. Store pickup is available at checkout for every shop, free of charge.',
  },
  {
    id: 'order-delayed',
    category: 'delivery',
    q: 'What if my order is delayed?',
    a: 'Check order status in My Orders. For delays, contact the shop via the details in your order.',
  },

  // ── Account ──
  {
    id: 'reset-password',
    category: 'account',
    q: 'How do I reset my password?',
    a: 'Click "Forgot Password" on the login page and enter your email. We\'ll email you a verification code; enter it, then choose a new password.',
    link: { to: '/forgot-password', label: 'Reset your password' },
  },
  {
    id: 'payment-security',
    category: 'account',
    q: 'Is my payment info secure?',
    a: 'Yes. All payments go through Razorpay\'s PCI-compliant gateway. We never store card details.',
    external: { href: 'https://razorpay.com/security/', label: 'Razorpay security and compliance portal' },
  },
  {
    id: 'delete-account',
    category: 'account',
    q: 'How do I delete my account?',
    a: 'Contact support@buyntra.in. Account deletion is permanent.',
    link: { to: '/contact', label: 'Contact Buyntra support' },
  },
];

export const faqsByCategory = (categoryId) => FAQS.filter((faq) => faq.category === categoryId);

export const faqsById = (ids) =>
  ids.map((id) => FAQS.find((faq) => faq.id === id)).filter(Boolean);
