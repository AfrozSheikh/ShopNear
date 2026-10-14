/**
 * The FAQ answers, shared by the FAQ page and the Contact page so the two can
 * never drift apart again. Each answer must match how the app actually works;
 * when a flow changes (checkout, cancellation, sign-up), update the answer here
 * and the review entry in ./pages.js.
 *
 * `id` is stable — other pages pick answers by it. `link` is optional and
 * points to the page that answers the question in full.
 */
export const ALL_FAQS = {
  general: [
    { id: 'what-is-buyntra', q: 'What is Buyntra?', a: 'Buyntra connects customers with offline shops — so you can discover nearby stores, check real-time stock, and order online or visit in person.', link: { to: '/about', label: 'Read more about Buyntra' } },
    { id: 'free-for-customers', q: 'Is Buyntra free for customers?', a: 'Completely free. No platform fees or subscriptions for customers.' },
    { id: 'cities', q: 'Which cities is Buyntra live in?', a: 'Buyntra is available wherever partner shops have joined. Share your location to see shops near you.' },
    { id: 'shop-verification', q: 'How are shops verified?', a: 'Our team manually reviews each shop\'s details, government ID, photos and map location before approving it — usually within 24–48 hours.' },
  ],
  customers: [
    { id: 'find-shops', q: 'How do I find shops near me?', a: 'Allow location access, or type your area, city or pincode to set your location. Buyntra then shows verified shops within the radius you choose.', link: { to: '/shops', label: 'Browse shops near you' } },
    { id: 'check-stock', q: 'Can I check stock before visiting?', a: 'Yes. Every product shows whether it is in stock at the shop right now.', link: { to: '/products', label: 'Browse products from nearby shops' } },
    { id: 'browse-without-account', q: 'Do I need an account to browse?', a: 'You can browse shops and products freely. An account is needed only to place orders or book services.' },
    { id: 'multiple-shops-order', q: 'Can I order from multiple shops?', a: 'Yes, one shop at a time. Your cart holds items from a single shop, so check out before adding items from another shop.' },
  ],
  'shop-owners': [
    { id: 'register-shop', q: 'How do I register my shop?', a: 'Click "Sell on Buyntra", fill in your shop details and upload a government ID. Verification takes 24–48 hours.', link: { to: '/sell', label: 'See how selling on Buyntra works' } },
    { id: 'documents', q: 'What documents are required?', a: 'A government ID is required. Your GST number and up to 5 shop photos are optional, though photos help customers recognise your shop.' },
    { id: 'commission', q: 'What commission does Buyntra charge?', a: 'A transparent 5–10% commission only on successful orders. No monthly fees, ever.', link: { to: '/sell', label: 'See pricing for shop owners' } },
    { id: 'multiple-shops-owner', q: 'Can I have multiple shops?', a: 'Yes — one account can manage multiple shop listings from the Owner Dashboard.' },
  ],
  orders: [
    { id: 'place-order', q: 'How do I place an order?', a: 'Add items to your cart, go to checkout, choose delivery or pickup and a payment method, and confirm. The shop is notified by email.' },
    { id: 'track-order', q: 'How do I track my order?', a: 'Open My Orders. Each order shows its current status as the shop updates it.' },
    { id: 'payment-methods', q: 'What payment methods are accepted?', a: 'Online payment through Razorpay (UPI, credit/debit cards and net banking), Cash on Delivery, or Pay Later if a shop has opened a credit account for you.' },
    { id: 'cancel-order', q: 'Can I cancel my order?', a: 'Yes. You can cancel from the order page until the shop sends it out for delivery or marks it ready for pickup. After that, contact the shop directly.' },
    { id: 'refunds', q: 'How do refunds work?', a: 'If you paid online, the payment is refunded automatically through Razorpay when the shop rejects your order or you cancel it. For any other problem, contact support.', link: { to: '/shipping-returns', label: 'Read our shipping and returns policy' } },
  ],
  delivery: [
    { id: 'delivery', q: 'How does delivery work?', a: 'Shops that deliver set their own delivery radius (up to 25 km) and delivery charge, both shown at checkout. Some shops are pickup only. Delivery time depends on the shop and your distance.', link: { to: '/shipping-returns', label: 'Read how store delivery works' } },
    { id: 'pickup', q: 'Can I pick up my order?', a: 'Yes. Every shop offers free in-store pickup — choose it at checkout.' },
    { id: 'delayed-order', q: 'What if my order is delayed?', a: 'Check the order status in My Orders. For delays, contact the shop using the details on your order.' },
  ],
  account: [
    { id: 'reset-password', q: 'How do I reset my password?', a: 'Click "Forgot Password" on the login page, enter your email, then enter the one-time code (OTP) we email you and choose a new password.', link: { to: '/forgot-password', label: 'Reset your password' } },
    { id: 'payment-security', q: 'Is my payment info secure?', a: 'Yes. All online payments go through Razorpay\'s PCI-compliant gateway. We never store card details.', link: { to: '/privacy', label: 'Read our privacy policy' } },
    { id: 'delete-account', q: 'How do I delete my account?', a: 'Email support@buyntra.in. Account deletion is permanent.' },
  ],
};

const BY_ID = Object.fromEntries(Object.values(ALL_FAQS).flat().map((faq) => [faq.id, faq]));

/** The FAQs with these ids, in the order given. Unknown ids are skipped. */
export const pickFaqs = (ids) => ids.map((id) => BY_ID[id]).filter(Boolean);
