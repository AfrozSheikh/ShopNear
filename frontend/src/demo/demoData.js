// Hardcoded demo shops & products, merged into API responses so the app can be
// demoed without backend data. Disable with VITE_DEMO_MODE=false.
import { HOMEPAGE_CATEGORY_GROUPS } from '../utils/constants';

export const DEMO_ENABLED = (process.env.NEXT_PUBLIC_DEMO_MODE || process.env.VITE_DEMO_MODE) !== 'false';

// Business categories a listing request is limited to, or null for any.
const requestedShopCategories = (params) => {
  const single = params.category || params.businessCategory;
  if (single) return [single];
  if (params.categoryGroup) {
    return HOMEPAGE_CATEGORY_GROUPS.find((group) => group.value === params.categoryGroup)?.categories || [];
  }
  return null;
};

const img = (id) => ({ url: `https://images.unsplash.com/${id}?auto=format&fit=crop&w=900&q=80` });

const hours = (open = '09:00', close = '21:00', sundayClosed = false) => ({
  monday: { open, close, closed: false },
  tuesday: { open, close, closed: false },
  wednesday: { open, close, closed: false },
  thursday: { open, close, closed: false },
  friday: { open, close, closed: false },
  saturday: { open, close, closed: false },
  sunday: sundayClosed ? { closed: true } : { open, close, closed: false },
});

// Offsets (deg) from the user's location so demo shops always appear "nearby".
const BASE = { lat: 18.5204, lng: 73.8567 }; // Pune

const SHOPS_RAW = [
  {
    _id: 'demo-shop-1',
    name: 'Shree Ganesh Kirana Stores',
    description: 'Your neighbourhood kirana since 1998. Fresh staples, pulses, spices, packaged foods and daily household needs — home delivery within 30 minutes.',
    businessType: 'retail_store',
    businessCategory: 'grocery',
    images: [img('photo-1542838132-92c53300491e'), img('photo-1604719312566-8912e9227c6a')],
    rating: 4.6, totalRatings: 328,
    address: { street: 'Shop 4, Karve Road, Near Nal Stop', city: 'Pune', state: 'Maharashtra', pincode: '411004', country: 'India' },
    offset: [0.004, 0.003],
    contactNumber: '+91 98220 41567', email: 'shreeganeshkirana@gmail.com',
    businessHours: hours('07:30', '22:00'),
    isDeliveryAvailable: true, deliveryRadius: 5, minOrderAmount: 199,
  },
  {
    _id: 'demo-shop-2',
    name: 'Digital Point Electronics',
    description: 'Authorised dealer for Apple, Samsung, Sony, boAt and JBL. Genuine products with GST invoice and brand warranty. EMI available.',
    businessType: 'hybrid',
    businessCategory: 'electronics',
    images: [img('photo-1498049794561-7780e7231661'), img('photo-1511707171634-5f897ff02aa9')],
    rating: 4.4, totalRatings: 512,
    address: { street: '12, FC Road, Shivajinagar', city: 'Pune', state: 'Maharashtra', pincode: '411005', country: 'India' },
    offset: [0.011, -0.006],
    contactNumber: '+91 98509 22314', email: 'sales@digitalpointpune.in',
    gstNumber: '27AAFCD4521K1Z8',
    businessHours: hours('10:30', '21:30'),
    isDeliveryAvailable: true, deliveryRadius: 10, minOrderAmount: 0,
  },
  {
    _id: 'demo-shop-3',
    name: 'The Baker’s Oven',
    description: 'Freshly baked breads, eggless cakes, cookies and French pastries — baked every morning. Custom birthday cakes on 24-hour notice.',
    businessType: 'retail_store',
    businessCategory: 'bakery',
    images: [img('photo-1509440159596-0249088772ff'), img('photo-1555507036-ab1f4038808a')],
    rating: 4.8, totalRatings: 941,
    address: { street: 'Lane 5, Koregaon Park', city: 'Pune', state: 'Maharashtra', pincode: '411001', country: 'India' },
    offset: [-0.006, 0.009],
    contactNumber: '+91 97654 88120', email: 'hello@thebakersoven.in',
    businessHours: hours('08:00', '22:30'),
    isDeliveryAvailable: true, deliveryRadius: 6, minOrderAmount: 249,
  },
  {
    _id: 'demo-shop-4',
    name: 'Wellness Plus Pharmacy',
    description: 'Licensed chemist & druggist. Prescription medicines, OTC, vitamins, baby care and health devices. 24x7 emergency delivery.',
    businessType: 'retail_store',
    businessCategory: 'pharmacy',
    images: [img('photo-1587854692152-cbe660dbde88'), img('photo-1471864190281-a93a3070b6de')],
    rating: 4.5, totalRatings: 267,
    address: { street: 'Ground Floor, Aundh Road, Near Bremen Chowk', city: 'Pune', state: 'Maharashtra', pincode: '411007', country: 'India' },
    offset: [0.008, 0.012],
    contactNumber: '+91 99230 77451', email: 'care@wellnessplus.in',
    businessHours: hours('00:00', '23:59'),
    isDeliveryAvailable: true, deliveryRadius: 8, minOrderAmount: 0,
  },
  {
    _id: 'demo-shop-5',
    name: 'Urban Threads Fashion',
    description: 'Trendy menswear and womenswear — casual tees, denims, ethnic kurtas and sneakers. New arrivals every week.',
    businessType: 'retail_store',
    businessCategory: 'fashion',
    images: [img('photo-1441986300917-64674bd600d8'), img('photo-1521572163474-6864f9cf17ab')],
    rating: 4.3, totalRatings: 184,
    address: { street: 'Phoenix Market City, Viman Nagar', city: 'Pune', state: 'Maharashtra', pincode: '411014', country: 'India' },
    offset: [-0.013, -0.004],
    contactNumber: '+91 90110 36782', email: 'store@urbanthreads.in',
    businessHours: hours('11:00', '22:00'),
    isDeliveryAvailable: false, deliveryRadius: 0, minOrderAmount: 0,
  },
  {
    _id: 'demo-shop-6',
    name: 'Green Basket Fruits & Vegetables',
    description: 'Farm-fresh fruits and vegetables sourced daily from Market Yard. Organic range available. Free delivery above ₹299.',
    businessType: 'retail_store',
    businessCategory: 'vegetables_fruits',
    images: [img('photo-1488459716781-31db52582fe9'), img('photo-1560806887-1e4cd0b6cbd6')],
    rating: 4.7, totalRatings: 403,
    address: { street: 'Baner Road, Opp. Balewadi High Street', city: 'Pune', state: 'Maharashtra', pincode: '411045', country: 'India' },
    offset: [0.002, -0.011],
    contactNumber: '+91 98906 51239', email: 'greenbasketpune@gmail.com',
    businessHours: hours('06:30', '21:00'),
    isDeliveryAvailable: true, deliveryRadius: 4, minOrderAmount: 149,
  },
  {
    _id: 'demo-shop-7',
    name: 'Gokul Dairy & Sweets',
    description: 'Fresh milk, paneer, curd, ghee and cheese from our own dairy farm in Mulshi. Morning and evening delivery.',
    businessType: 'retail_store',
    businessCategory: 'dairy',
    images: [img('photo-1550583724-b2692b85b150'), img('photo-1486297678162-eb2a19b0a32d')],
    rating: 4.6, totalRatings: 356,
    address: { street: 'Sinhgad Road, Near Rajaram Bridge', city: 'Pune', state: 'Maharashtra', pincode: '411030', country: 'India' },
    offset: [-0.009, -0.009],
    contactNumber: '+91 98231 60447', email: 'gokuldairy.pune@gmail.com',
    businessHours: hours('06:00', '21:30'),
    isDeliveryAvailable: true, deliveryRadius: 5, minOrderAmount: 99,
  },
  {
    _id: 'demo-shop-8',
    name: 'Mobile Zone Accessories',
    description: 'Phone covers, tempered glass, chargers, power banks and earphones for all brands. Screen-guard fitting free on purchase.',
    businessType: 'hybrid',
    businessCategory: 'mobile_accessories',
    images: [img('photo-1583394838336-acd977736f90'), img('photo-1511707171634-5f897ff02aa9')],
    rating: 4.2, totalRatings: 219,
    address: { street: 'Shop 18, Laxmi Road, Budhwar Peth', city: 'Pune', state: 'Maharashtra', pincode: '411002', country: 'India' },
    offset: [0.006, -0.002],
    contactNumber: '+91 97300 18825', email: 'mobilezone.laxmiroad@gmail.com',
    businessHours: hours('10:00', '21:00', true),
    isDeliveryAvailable: true, deliveryRadius: 7, minOrderAmount: 0,
  },
  {
    _id: 'demo-shop-9',
    name: 'Step Up Footwear',
    description: 'Sports shoes, formal shoes, sandals and kids footwear from Nike, Puma, Bata and Woodland. Easy size exchange within 7 days.',
    businessType: 'retail_store',
    businessCategory: 'footwear',
    images: [img('photo-1460353581641-37baddab0fa2'), img('photo-1549298916-b41d501d3772')],
    rating: 4.4, totalRatings: 172,
    address: { street: 'MG Road, Camp', city: 'Pune', state: 'Maharashtra', pincode: '411001', country: 'India' },
    offset: [-0.004, 0.015],
    contactNumber: '+91 98814 27730', email: 'stepupfootwear.camp@gmail.com',
    businessHours: hours('10:30', '21:30'),
    isDeliveryAvailable: true, deliveryRadius: 8, minOrderAmount: 499,
  },
  {
    _id: 'demo-shop-10',
    name: 'Spice Route Family Restaurant',
    description: 'Authentic North Indian, Maharashtrian thali and Hyderabadi biryani. Pure ingredients, family seating, quick takeaway.',
    businessType: 'retail_store',
    businessCategory: 'restaurant',
    images: [img('photo-1517248135467-4c7edcad34c4'), img('photo-1585937421612-70a008356fbe')],
    rating: 4.5, totalRatings: 1284,
    address: { street: 'Prabhat Road, Lane 3, Erandwane', city: 'Pune', state: 'Maharashtra', pincode: '411004', country: 'India' },
    offset: [0.001, 0.006],
    contactNumber: '+91 20 2567 3390', email: 'orders@spiceroutepune.in',
    businessHours: hours('11:30', '23:00'),
    isDeliveryAvailable: true, deliveryRadius: 6, minOrderAmount: 199,
  },
  {
    _id: 'demo-shop-11',
    name: 'Glamour Studio Unisex Salon',
    description: 'Haircuts, hair spa, colouring, facials and bridal makeup by trained stylists. Also retail of professional hair and skin products.',
    businessType: 'hybrid',
    businessCategory: 'salon',
    images: [img('photo-1560066984-138dadb4c035'), img('photo-1522337360788-8b13dee7a37e')],
    rating: 4.7, totalRatings: 488,
    address: { street: 'Kalyani Nagar, Near Central Avenue', city: 'Pune', state: 'Maharashtra', pincode: '411006', country: 'India' },
    offset: [-0.011, 0.005],
    contactNumber: '+91 99702 55184', email: 'book@glamourstudio.in',
    businessHours: hours('10:00', '20:30'),
    isDeliveryAvailable: false, deliveryRadius: 0, minOrderAmount: 0,
  },
  {
    _id: 'demo-shop-12',
    name: 'Saraswati Book & Stationery Depot',
    description: 'School & college books, notebooks, art supplies, office stationery and printing. Bulk orders for schools and offices.',
    businessType: 'retail_store',
    businessCategory: 'stationery',
    images: [img('photo-1456735190827-d1262f71b8a3'), img('photo-1544947950-fa07a98d237f')],
    rating: 4.5, totalRatings: 143,
    address: { street: 'Appa Balwant Chowk, Sadashiv Peth', city: 'Pune', state: 'Maharashtra', pincode: '411030', country: 'India' },
    offset: [0.005, 0.001],
    contactNumber: '+91 98224 90316', email: 'saraswatidepot@gmail.com',
    businessHours: hours('09:00', '20:30', true),
    isDeliveryAvailable: true, deliveryRadius: 4, minOrderAmount: 150,
  },
  {
    _id: 'demo-shop-13',
    name: 'Tanishka Jewellers',
    description: 'BIS hallmarked gold, certified diamond and silver jewellery. Lightweight daily-wear and bridal collections.',
    businessType: 'retail_store',
    businessCategory: 'jewellery',
    images: [img('photo-1515562141207-7a88fb7ce338'), img('photo-1599643478518-a784e5dc4c8f')],
    rating: 4.8, totalRatings: 97,
    address: { street: 'Ravivar Peth, Near Tulshibaug', city: 'Pune', state: 'Maharashtra', pincode: '411002', country: 'India' },
    offset: [0.007, 0.004],
    contactNumber: '+91 98600 72219', email: 'contact@tanishkajewellers.in',
    gstNumber: '27AAKFT8837M1ZQ',
    businessHours: hours('10:30', '20:30'),
    isDeliveryAvailable: false, deliveryRadius: 0, minOrderAmount: 0,
  },
  {
    _id: 'demo-shop-14',
    name: 'HomeCraft Furniture',
    description: 'Solid-wood and engineered furniture — sofas, beds, dining sets and study tables. Free delivery and installation in Pune.',
    businessType: 'retail_store',
    businessCategory: 'furniture',
    images: [img('photo-1555041469-a586c61ea9bc'), img('photo-1586023492125-27b2c045efd7')],
    rating: 4.3, totalRatings: 126,
    address: { street: 'Wakad–Hinjewadi Road, Wakad', city: 'Pune', state: 'Maharashtra', pincode: '411057', country: 'India' },
    offset: [0.016, -0.013],
    contactNumber: '+91 90960 43318', email: 'sales@homecraftfurniture.in',
    businessHours: hours('10:00', '21:00'),
    isDeliveryAvailable: true, deliveryRadius: 25, minOrderAmount: 0,
  },
  {
    _id: 'demo-shop-15',
    name: 'Patil Hardware & Tools',
    description: 'Power tools, hand tools, plumbing, electricals, paints and fasteners. Bosch, Stanley and Asian Paints dealer.',
    businessType: 'retail_store',
    businessCategory: 'hardware',
    images: [img('photo-1581783898377-1c85bf937427'), img('photo-1504148455328-c376907d081c')],
    rating: 4.4, totalRatings: 211,
    address: { street: 'Hadapsar Industrial Estate Road', city: 'Pune', state: 'Maharashtra', pincode: '411013', country: 'India' },
    offset: [-0.015, 0.011],
    contactNumber: '+91 98503 11642', email: 'patilhardware.hadapsar@gmail.com',
    businessHours: hours('09:00', '20:00', true),
    isDeliveryAvailable: true, deliveryRadius: 10, minOrderAmount: 300,
  },
  {
    _id: 'demo-shop-16',
    name: 'Glow & Care Beauty Store',
    description: 'Skincare, haircare, cosmetics and fragrances from Lakmé, Minimalist, The Derma Co, Nivea and more. 100% genuine products.',
    businessType: 'retail_store',
    businessCategory: 'personal_care',
    images: [img('photo-1556228578-8c89e6adf883'), img('photo-1571781926291-c477ebfd024b')],
    rating: 4.6, totalRatings: 302,
    address: { street: 'Amanora Mall, Hadapsar', city: 'Pune', state: 'Maharashtra', pincode: '411028', country: 'India' },
    offset: [-0.007, -0.014],
    contactNumber: '+91 97672 30915', email: 'hello@glowandcare.in',
    businessHours: hours('10:30', '22:00'),
    isDeliveryAvailable: true, deliveryRadius: 10, minOrderAmount: 299,
  },
  {
    _id: 'demo-shop-17',
    name: 'Laxmi Saree & Textile Emporium',
    description: 'Paithani, Banarasi, Kanjeevaram and cotton sarees, dress materials and suiting-shirting fabric. Serving Pune families for 40 years.',
    businessType: 'retail_store',
    businessCategory: 'textile',
    images: [img('photo-1610701596007-11502861dcfa'), img('photo-1558171813-4c088753af8f')],
    rating: 4.7, totalRatings: 389,
    address: { street: 'Laxmi Road, Near Dagdusheth Ganpati', city: 'Pune', state: 'Maharashtra', pincode: '411002', country: 'India' },
    offset: [0.0065, 0.0005],
    contactNumber: '+91 98224 11873', email: 'laxmisarees.pune@gmail.com',
    businessHours: hours('10:30', '21:00'),
    isDeliveryAvailable: true, deliveryRadius: 15, minOrderAmount: 999,
  },
  {
    _id: 'demo-shop-18',
    name: 'Vaidya Ayurvedic Aushadhalaya',
    description: 'Classical Ayurvedic medicines, herbal oils, churnas and chyawanprash from Patanjali, Dabur, Baidyanath and Kerala Ayurveda. Free Vaidya consultation on Saturdays.',
    businessType: 'retail_store',
    businessCategory: 'ayurveda',
    images: [img('photo-1471193945509-9ad0617afabf'), img('photo-1608571423902-eed4a5ad8108')],
    rating: 4.6, totalRatings: 158,
    address: { street: 'Tilak Road, Near S.P. College', city: 'Pune', state: 'Maharashtra', pincode: '411030', country: 'India' },
    offset: [-0.003, -0.001],
    contactNumber: '+91 98230 55614', email: 'vaidyaaushadhalaya@gmail.com',
    businessHours: hours('09:00', '20:30', true),
    isDeliveryAvailable: true, deliveryRadius: 6, minOrderAmount: 199,
  },
  {
    _id: 'demo-shop-19',
    name: 'MuscleHub Nutrition & Fitness',
    description: 'Authentic whey protein, pre-workouts, gym gear and fitness equipment. Every product with authenticity QR code.',
    businessType: 'retail_store',
    businessCategory: 'health_fitness',
    images: [img('photo-1517836357463-d25dfeac3438'), img('photo-1593095948071-474c5cc2989d')],
    rating: 4.5, totalRatings: 276,
    address: { street: 'Pimple Saudagar, Kunal Icon Road', city: 'Pune', state: 'Maharashtra', pincode: '411027', country: 'India' },
    offset: [0.013, -0.009],
    contactNumber: '+91 90280 64419', email: 'support@musclehubpune.in',
    businessHours: hours('10:00', '21:30'),
    isDeliveryAvailable: true, deliveryRadius: 12, minOrderAmount: 0,
  },
  {
    _id: 'demo-shop-20',
    name: 'Little Steps Baby Store',
    description: 'Diapers, baby food, feeding bottles, toys, strollers and newborn clothing from Pampers, Himalaya, Mee Mee and Chicco.',
    businessType: 'retail_store',
    businessCategory: 'baby_products',
    images: [img('photo-1515488042361-ee00e0ddd4e4'), img('photo-1519689680058-324335c77eba')],
    rating: 4.7, totalRatings: 214,
    address: { street: 'Magarpatta City, Destination Centre', city: 'Pune', state: 'Maharashtra', pincode: '411028', country: 'India' },
    offset: [-0.012, 0.013],
    contactNumber: '+91 97671 48820', email: 'hello@littlestepsbaby.in',
    businessHours: hours('10:00', '21:30'),
    isDeliveryAvailable: true, deliveryRadius: 8, minOrderAmount: 299,
  },
  {
    _id: 'demo-shop-21',
    name: 'Fresh Catch Meat & Seafood',
    description: 'Hygienically cut fresh chicken, mutton and coastal seafood — surmai, pomfret and prawns delivered straight from Ratnagiri. FSSAI licensed.',
    businessType: 'retail_store',
    businessCategory: 'meat_seafood',
    images: [img('photo-1607623814075-e51df1bdc82f'), img('photo-1535140728325-a4d3707eee61')],
    rating: 4.4, totalRatings: 331,
    address: { street: 'NIBM Road, Kondhwa', city: 'Pune', state: 'Maharashtra', pincode: '411048', country: 'India' },
    offset: [-0.016, 0.003],
    contactNumber: '+91 98817 20463', email: 'orders@freshcatchpune.in',
    businessHours: hours('07:00', '21:00'),
    isDeliveryAvailable: true, deliveryRadius: 6, minOrderAmount: 299,
  },
  {
    _id: 'demo-shop-22',
    name: 'Banarasi Paan Corner',
    description: 'Famous meetha paan, chocolate paan and fire paan, plus mukhwas, cold drinks and snacks. Open late every night.',
    businessType: 'retail_store',
    businessCategory: 'paan_tobacco',
    images: [img('photo-1581636625402-29b2a704ef13'), img('photo-1621939514649-280e2ee25f60')],
    rating: 4.6, totalRatings: 612,
    address: { street: 'JM Road, Opp. Balgandharva Rangmandir', city: 'Pune', state: 'Maharashtra', pincode: '411004', country: 'India' },
    offset: [0.0035, 0.002],
    contactNumber: '+91 98905 33107', email: 'banarasipaancorner@gmail.com',
    businessHours: hours('12:00', '23:59'),
    isDeliveryAvailable: true, deliveryRadius: 3, minOrderAmount: 100,
  },
  {
    _id: 'demo-shop-23',
    name: 'Paws & Tails Pet Store',
    description: 'Pet food, treats, toys, grooming supplies and accessories for dogs, cats, birds and fish. Royal Canin, Pedigree and Drools stockist.',
    businessType: 'retail_store',
    businessCategory: 'other',
    images: [img('photo-1548199973-03cce0bbc87b'), img('photo-1601758228041-f3b2795255f1')],
    rating: 4.8, totalRatings: 247,
    address: { street: 'Bavdhan, Chandani Chowk Road', city: 'Pune', state: 'Maharashtra', pincode: '411021', country: 'India' },
    offset: [-0.001, -0.016],
    contactNumber: '+91 97649 12058', email: 'woof@pawsandtails.in',
    businessHours: hours('09:30', '21:00'),
    isDeliveryAvailable: true, deliveryRadius: 10, minOrderAmount: 399,
  },
  {
    _id: 'demo-shop-24',
    name: 'The Gift Gallery',
    description: 'Personalised gifts, hampers, photo frames, flowers and décor for birthdays, anniversaries and festivals. Same-day delivery across Pune.',
    businessType: 'retail_store',
    businessCategory: 'other',
    images: [img('photo-1513885535751-8b9238bd345a'), img('photo-1549465220-1a8b9238cd48')],
    rating: 4.5, totalRatings: 193,
    address: { street: 'Aundh–Baner Link Road, Pallod Farms', city: 'Pune', state: 'Maharashtra', pincode: '411045', country: 'India' },
    offset: [0.011, -0.015],
    contactNumber: '+91 90113 70284', email: 'orders@thegiftgallery.in',
    businessHours: hours('10:00', '22:00'),
    isDeliveryAvailable: true, deliveryRadius: 20, minOrderAmount: 499,
  },
];

const P = (shopId, n, name, price, mrp, photo, unit, qty, description, extra = {}) => ({
  _id: `demo-prod-${shopId.split('-').pop()}-${n}`,
  shopId, name, price, mrp, images: [img(photo)], unit,
  availableQuantity: qty, quantity: qty, isInStock: qty > 0,
  description, rating: extra.rating ?? 4.3 + ((n * 7) % 6) / 10,
  totalRatings: extra.totalRatings ?? 20 + n * 17,
  sku: `BY-${shopId.split('-').pop()}${String(n).padStart(3, '0')}`,
  tags: extra.tags || [],
});

const PRODUCTS_RAW = [
  P('demo-shop-1', 1, 'India Gate Basmati Rice Classic 5 kg', 649, 799, 'photo-1586201375761-83865001e31c', 'pack', 42, 'Long-grain aged basmati rice with rich aroma. Ideal for biryani and pulao.'),
  P('demo-shop-1', 2, 'Fortune Sunlite Refined Sunflower Oil 1 L', 145, 170, 'photo-1474979266404-7eaacbcd87c5', 'bottle', 80, 'Light and healthy refined sunflower oil, rich in Vitamin E.'),
  P('demo-shop-1', 3, 'Amul Taaza Toned Milk 1 L', 68, 68, 'photo-1563636619-e9143da7973b', 'pack', 120, 'Pasteurised toned milk — fresh every morning.'),
  P('demo-shop-1', 4, 'Tata Coffee Grand Premium 100 g', 210, 245, 'photo-1559056199-641a0ac8b55e', 'jar', 25, 'Rich instant coffee with coffee-bean granules for a real filter-coffee taste.'),
  P('demo-shop-2', 1, 'Apple iPhone 15 (128 GB) – Black', 69900, 79900, 'photo-1592750475338-74b7b21085ab', 'piece', 6, 'A16 Bionic chip, 48 MP main camera, Dynamic Island, USB-C. 1-year Apple warranty.'),
  P('demo-shop-2', 2, 'Sony WH-1000XM5 Wireless Noise Cancelling Headphones', 26990, 34990, 'photo-1505740420928-5e560c06d30e', 'piece', 9, 'Industry-leading noise cancellation, 30-hour battery, multipoint connection.'),
  P('demo-shop-2', 3, 'Apple AirPods Pro (2nd Gen) with USB-C', 20900, 24900, 'photo-1590658268037-6bf12165a8df', 'piece', 12, 'Active noise cancellation, adaptive audio and personalised spatial audio.'),
  P('demo-shop-2', 4, 'JBL Flip 6 Portable Bluetooth Speaker', 9999, 13999, 'photo-1608043152269-423dbba4e7e1', 'piece', 14, 'IP67 waterproof, 12-hour playtime, bold JBL Pro Sound.'),
  P('demo-shop-2', 5, 'HP 15s Laptop – Intel Core i5 12th Gen, 16 GB, 512 GB SSD', 54990, 66999, 'photo-1496181133206-80ce9b88a853', 'piece', 4, '15.6" FHD display, Windows 11, MS Office 2021. 1-year onsite warranty.'),
  P('demo-shop-2', 6, 'Fossil Gen 6 Smartwatch', 18995, 23995, 'photo-1523275335684-37898b6baf30', 'piece', 0, 'Wear OS, SpO2, heart-rate tracking and fast charging.'),
  P('demo-shop-3', 1, 'Chocolate Truffle Cake (1 kg, Eggless)', 899, 1050, 'photo-1578985545062-69928b1d9587', 'piece', 8, 'Moist chocolate sponge layered with Belgian dark-chocolate ganache.'),
  P('demo-shop-3', 2, 'Butter Croissant (Pack of 4)', 240, 280, 'photo-1555507036-ab1f4038808a', 'pack', 20, 'Flaky, all-butter croissants baked fresh every morning.'),
  P('demo-shop-3', 3, 'Choco-Chip Cookies 250 g', 180, 200, 'photo-1499636136210-6f4ee915583e', 'box', 35, 'Crunchy cookies loaded with chocolate chips.'),
  P('demo-shop-3', 4, 'Multigrain Sourdough Bread 400 g', 150, 150, 'photo-1509440159596-0249088772ff', 'loaf', 15, 'Slow-fermented sourdough with oats, flax and sunflower seeds.'),
  P('demo-shop-4', 1, 'HealthKart Multivitamin – 60 Tablets', 499, 699, 'photo-1584308666744-24d5c474f2ae', 'bottle', 30, 'Daily multivitamin with 25 essential vitamins and minerals.'),
  P('demo-shop-4', 2, 'Dolo 650 mg – Strip of 15 Tablets', 32, 34, 'photo-1471864190281-a93a3070b6de', 'strip', 200, 'Paracetamol tablets for fever and mild pain relief. Use as directed by a physician.'),
  P('demo-shop-4', 3, 'Vitamin C + Zinc Effervescent – 20 Tablets', 275, 320, 'photo-1587854692152-cbe660dbde88', 'tube', 45, 'Orange-flavoured immunity booster.'),
  P('demo-shop-5', 1, 'Men’s Classic Cotton Crew-Neck T-Shirt', 599, 999, 'photo-1521572163474-6864f9cf17ab', 'piece', 50, '100% combed cotton, regular fit. Sizes S–XXL.'),
  P('demo-shop-5', 2, 'Slim-Fit Stretch Denim Jeans', 1499, 2499, 'photo-1542272604-787c3835535d', 'piece', 22, 'Mid-rise, 5-pocket slim-fit jeans with stretch comfort.'),
  P('demo-shop-5', 3, 'Running Sneakers – Red', 2999, 4499, 'photo-1542291026-7eec264c27ff', 'pair', 11, 'Lightweight cushioned sole for everyday runs and casual wear.'),
  P('demo-shop-6', 1, 'Shimla Apples (1 kg)', 180, 220, 'photo-1560806887-1e4cd0b6cbd6', 'kg', 60, 'Crisp and juicy apples, handpicked from Himachal orchards.'),
  P('demo-shop-6', 2, 'Robusta Bananas (1 dozen)', 60, 70, 'photo-1571771894821-ce9b6c11b08e', 'dozen', 90, 'Naturally ripened, sweet bananas.'),
  P('demo-shop-6', 3, 'Farm Fresh Tomatoes (1 kg)', 40, 50, 'photo-1546094096-0df4bcaaa337', 'kg', 75, 'Red, ripe tomatoes sourced this morning from Market Yard.'),
  P('demo-shop-7', 1, 'Fresh Cow Milk (1 L Glass Bottle)', 72, 72, 'photo-1550583724-b2692b85b150', 'bottle', 100, 'Unprocessed farm cow milk, delivered chilled within hours of milking.'),
  P('demo-shop-7', 2, 'Malai Paneer 500 g', 220, 250, 'photo-1631452180519-c014fe946bc7', 'pack', 30, 'Soft, fresh paneer made from full-cream milk every morning.'),
  P('demo-shop-7', 3, 'Aged Cheddar Cheese Block 200 g', 340, 395, 'photo-1486297678162-eb2a19b0a32d', 'block', 18, 'Rich, sharp cheddar — perfect for sandwiches and pasta.'),
  P('demo-shop-8', 1, 'Mi 20000 mAh Power Bank (18W Fast Charge)', 1799, 2499, 'photo-1609091839311-d5365f9ff1c5', 'piece', 25, 'Dual USB output, Type-C input, 12-layer circuit protection.'),
  P('demo-shop-8', 2, 'boAt Rockerz 255 Pro+ Neckband', 1299, 3990, 'photo-1583394838336-acd977736f90', 'piece', 40, '60-hour playback, ASAP fast charge, IPX7 water resistance.'),
  P('demo-shop-8', 3, 'Silicone Back Cover for iPhone 15', 399, 799, 'photo-1601784551446-20c9e07cdbdb', 'piece', 60, 'Soft-touch silicone with microfibre lining and raised camera edge.'),
  P('demo-shop-9', 1, 'Nike Air Zoom Pegasus Running Shoes', 7495, 10295, 'photo-1460353581641-37baddab0fa2', 'pair', 8, 'Responsive Zoom Air cushioning for daily training runs.'),
  P('demo-shop-9', 2, 'Puma Unisex Casual Sneakers – White', 2799, 4999, 'photo-1549298916-b41d501d3772', 'pair', 16, 'Classic leather upper with cushioned SoftFoam+ insole.'),
  P('demo-shop-9', 3, 'Women’s Block Heel Sandals', 1499, 2299, 'photo-1543163521-1bf539c55dd2', 'pair', 12, 'Comfortable 2.5-inch block heels for office and party wear.'),
  P('demo-shop-10', 1, 'Hyderabadi Chicken Dum Biryani (Full)', 349, 399, 'photo-1563379091339-03b21ab4a4f8', 'plate', 50, 'Slow-cooked dum biryani with basmati rice, served with raita and salan.'),
  P('demo-shop-10', 2, 'Paneer Butter Masala + 2 Butter Naan', 289, 320, 'photo-1565557623262-b51c2513a641', 'combo', 50, 'Creamy tomato-cashew gravy with soft paneer cubes.'),
  P('demo-shop-10', 3, 'Special Maharashtrian Veg Thali', 249, 249, 'photo-1546833999-b9f581a1996d', 'plate', 40, 'Bhakri, pitla, bharli vangi, varan-bhaat, koshimbir and shrikhand.'),
  P('demo-shop-11', 1, 'L’Oréal Professional Hair Spa Cream 490 g', 899, 1150, 'photo-1522337360788-8b13dee7a37e', 'jar', 14, 'Deep-nourishing hair spa treatment used in our salon.'),
  P('demo-shop-11', 2, 'Salon Gift Card – Haircut + Hair Spa', 1199, 1599, 'photo-1560066984-138dadb4c035', 'voucher', 50, 'Redeemable at Glamour Studio for a haircut and hair spa session.'),
  P('demo-shop-12', 1, 'Classmate Long Notebooks – Pack of 6', 330, 390, 'photo-1531346878377-a5be20888e57', 'pack', 80, '172 pages each, single-line ruled, eco-friendly paper.'),
  P('demo-shop-12', 2, 'Camlin Art Kit with Water Colours', 499, 650, 'photo-1513364776144-60967b0f800f', 'kit', 20, 'Complete art kit with colours, brushes, crayons and sketch pens.'),
  P('demo-shop-12', 3, 'Atomic Habits – James Clear (Paperback)', 399, 799, 'photo-1544947950-fa07a98d237f', 'book', 15, 'International bestseller on building good habits and breaking bad ones.'),
  P('demo-shop-13', 1, '22K Gold Hallmarked Necklace (12 g)', 86500, 92000, 'photo-1599643478518-a784e5dc4c8f', 'piece', 3, 'BIS hallmarked 22K gold necklace with traditional temple design.'),
  P('demo-shop-13', 2, 'Solitaire Diamond Ring (0.25 ct, 18K)', 48900, 55000, 'photo-1605100804763-247f67b3557e', 'piece', 4, 'IGI-certified solitaire diamond set in 18K white gold.'),
  P('demo-shop-13', 3, '925 Sterling Silver Anklets (Pair)', 2450, 2900, 'photo-1515562141207-7a88fb7ce338', 'pair', 10, 'Pure silver payal with ghungroo detailing.'),
  P('demo-shop-14', 1, '3-Seater Fabric Sofa – Grey', 24999, 38999, 'photo-1555041469-a586c61ea9bc', 'piece', 5, 'Solid sheesham frame with high-density foam and premium fabric.'),
  P('demo-shop-14', 2, 'Ergonomic Wooden Accent Chair', 6499, 9999, 'photo-1503602642458-232111445657', 'piece', 9, 'Minimal Scandinavian-style chair in solid oak finish.'),
  P('demo-shop-15', 1, 'Bosch GSB 500W Impact Drill Kit', 3299, 4599, 'photo-1572981779307-38b8cabb2407', 'kit', 7, '500 W impact drill with 100-piece accessory set and carry case.'),
  P('demo-shop-15', 2, 'Stanley 36-Piece Screwdriver & Tool Set', 1199, 1650, 'photo-1581783898377-1c85bf937427', 'set', 18, 'Chrome-vanadium bits with ratchet handle for home repairs.'),
  P('demo-shop-16', 1, 'Minimalist 10% Niacinamide Face Serum 30 ml', 599, 649, 'photo-1608248597279-f99d160bfcbc', 'bottle', 35, 'Reduces acne marks and controls excess oil.'),
  P('demo-shop-16', 2, 'Nivea Soft Light Moisturising Cream 200 ml', 345, 399, 'photo-1556228578-8c89e6adf883', 'jar', 50, 'Non-sticky moisturiser with Vitamin E and jojoba oil.'),
  P('demo-shop-16', 3, 'Lakmé 9to5 Matte Lipstick – Crimson', 499, 575, 'photo-1586495777744-4413f21062fa', 'piece', 22, 'Long-lasting matte finish, enriched with Vitamin E.'),
  P('demo-shop-17', 1, 'Pure Silk Paithani Saree with Blouse Piece', 12500, 15999, 'photo-1610701596007-11502861dcfa', 'piece', 6, 'Handwoven Yeola Paithani with traditional peacock pallu and zari border.'),
  P('demo-shop-17', 2, 'Cotton Dress Material – Unstitched (3-piece)', 1199, 1799, 'photo-1558171813-4c088753af8f', 'set', 25, 'Printed cotton top, bottom and chiffon dupatta. 2.5 m each.'),
  P('demo-shop-18', 1, 'Dabur Chyawanprash 1 kg', 399, 445, 'photo-1471193945509-9ad0617afabf', 'jar', 40, 'Classic Ayurvedic immunity booster with 40+ herbs.'),
  P('demo-shop-18', 2, 'Kerala Ayurveda Kumkumadi Face Oil 30 ml', 695, 795, 'photo-1608571423902-eed4a5ad8108', 'bottle', 18, 'Saffron-based face oil for radiant, even skin tone.'),
  P('demo-shop-18', 3, 'Patanjali Ashwagandha Capsules – 60', 180, 200, 'photo-1584308666744-24d5c474f2ae', 'bottle', 50, 'Supports strength, stamina and stress relief.'),
  P('demo-shop-19', 1, 'MuscleBlaze Whey Protein 1 kg – Chocolate', 2399, 3299, 'photo-1593095948071-474c5cc2989d', 'jar', 20, '25 g protein per scoop, lab-tested, with authenticity QR.'),
  P('demo-shop-19', 2, 'Adjustable Dumbbell Set 20 kg', 2999, 4499, 'photo-1517836357463-d25dfeac3438', 'set', 7, 'Chrome handles with PVC plates — ideal for home workouts.'),
  P('demo-shop-19', 3, 'Anti-Slip Yoga Mat 6 mm', 699, 1299, 'photo-1544367567-0f2fcb009e0b', 'piece', 30, 'Extra-thick TPE mat with carrying strap.'),
  P('demo-shop-20', 1, 'Pampers Premium Care Diapers – M (54 pcs)', 1099, 1399, 'photo-1515488042361-ee00e0ddd4e4', 'pack', 35, 'Softest diapers with 12-hour protection and wetness indicator.'),
  P('demo-shop-20', 2, 'Himalaya Baby Care Gift Pack', 549, 650, 'photo-1519689680058-324335c77eba', 'pack', 20, 'Baby lotion, powder, soap, shampoo and massage oil.'),
  P('demo-shop-21', 1, 'Fresh Chicken Curry Cut (1 kg)', 280, 320, 'photo-1604503468506-a8da13d82791', 'kg', 40, 'Antibiotic-residue-free chicken, cleaned and cut into curry pieces.'),
  P('demo-shop-21', 2, 'Surmai (King Fish) Steaks – 500 g', 650, 750, 'photo-1535140728325-a4d3707eee61', 'pack', 12, 'Fresh Ratnagiri surmai, cleaned and sliced for fry.'),
  P('demo-shop-21', 3, 'Mutton Curry Cut (500 g)', 420, 460, 'photo-1607623814075-e51df1bdc82f', 'pack', 15, 'Tender goat meat with bone, perfect for rassa and curry.'),
  P('demo-shop-22', 1, 'Special Meetha Paan (Box of 5)', 150, 175, 'photo-1621939514649-280e2ee25f60', 'box', 60, 'Gulkand, coconut and cherry-filled sweet paan. Tobacco-free.'),
  P('demo-shop-22', 2, 'Royal Mukhwas Mouth Freshener 200 g', 120, 140, 'photo-1596040033229-a9821ebd058d', 'jar', 45, 'Roasted saunf, dhana dal and sugar-coated seeds.'),
  P('demo-shop-22', 3, 'Chilled Soft Drinks – Pack of 6 Cans', 240, 270, 'photo-1581636625402-29b2a704ef13', 'pack', 50, 'Assorted 300 ml cans, served chilled.'),
  P('demo-shop-23', 1, 'Pedigree Adult Dog Food – Chicken & Veg 3 kg', 799, 950, 'photo-1601758228041-f3b2795255f1', 'pack', 25, 'Complete nutrition for adult dogs with calcium and omega fatty acids.'),
  P('demo-shop-23', 2, 'Rope Chew Toy Combo for Dogs (3 pcs)', 349, 499, 'photo-1548199973-03cce0bbc87b', 'pack', 30, 'Durable cotton rope toys for chewing and tug-of-war.'),
  P('demo-shop-24', 1, 'Personalised Photo Frame with LED Lights', 899, 1299, 'photo-1513885535751-8b9238bd345a', 'piece', 20, 'Custom printed 8x10 photo frame with warm LED border.'),
  P('demo-shop-24', 2, 'Premium Chocolate & Dry Fruit Hamper', 1499, 1999, 'photo-1549465220-1a8b9238cd48', 'box', 15, 'Assorted chocolates, almonds, cashews and a greeting card in a gift box.'),
];

const haversineKm = (a, b) => {
  const R = 6371;
  const toRad = (d) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
};

// Anchor demo shops around the most recent real search point (the user's location).
let anchor = BASE;
const setAnchor = (params = {}) => {
  const lat = Number(params.lat);
  const lng = Number(params.lng);
  // Ignore the "whole country" fallback query (radius 5000) used when location is unknown.
  if (Number.isFinite(lat) && Number.isFinite(lng) && Number(params.radius || 0) < 1000) {
    anchor = { lat, lng };
  }
};

const buildShop = (raw, params) => {
  const { offset, ...shop } = raw;
  const pos = { lat: anchor.lat + offset[0], lng: anchor.lng + offset[1] };
  const hasPoint = params && Number.isFinite(Number(params.lat)) && Number(params.radius || 0) < 1000;
  return {
    ...shop,
    location: { type: 'Point', coordinates: [pos.lng, pos.lat] },
    distance: hasPoint ? Number(haversineKm(anchor, pos).toFixed(1)) : undefined,
    verificationStatus: 'approved',
    status: 'approved',
    isActive: true,
    isDemo: true,
    owner: 'demo-owner',
  };
};

const buildProduct = (raw, params) => {
  const { shopId, ...product } = raw;
  const shop = buildShop(SHOPS_RAW.find((s) => s._id === shopId), params);
  return {
    ...product,
    shop: shopId,
    shopName: shop.name,
    shopDetails: { _id: shop._id, name: shop.name, address: shop.address },
    distance: shop.distance,
    isDemo: true,
  };
};

const matches = (text, q) => !q || text.toLowerCase().includes(String(q).toLowerCase());

export const isDemoId = (id) => typeof id === 'string' && id.startsWith('demo-');

export const getDemoShops = (params = {}) => {
  if (!DEMO_ENABLED) return [];
  setAnchor(params);
  const q = params.q || params.search;
  const categories = requestedShopCategories(params);
  // Demo shops carry no catalog categories, so a catalog filter excludes them all.
  if (params.categoryId || params.subcategoryId) return [];
  return SHOPS_RAW
    .filter((s) => !categories || categories.includes(s.businessCategory))
    .filter((s) => matches(`${s.name} ${s.description} ${s.businessCategory}`, q))
    .map((s) => buildShop(s, params));
};

export const getDemoShopById = (id) => {
  const raw = SHOPS_RAW.find((s) => s._id === id);
  return raw ? buildShop(raw) : null;
};

export const getDemoProducts = (params = {}) => {
  if (!DEMO_ENABLED) return [];
  setAnchor(params);
  const q = params.q || params.search;
  // Demo products have no category, so they never belong in a category view.
  if (params.category || params.categoryGroup || params.categoryId || params.subcategoryId) return [];
  return PRODUCTS_RAW
    .filter((p) => !params.inStock || p.isInStock)
    .filter((p) => !params.minPrice || p.price >= Number(params.minPrice))
    .filter((p) => !params.maxPrice || p.price <= Number(params.maxPrice))
    .filter((p) => matches(`${p.name} ${p.description}`, q))
    .map((p) => buildProduct(p, params));
};

export const getDemoShopProducts = (shopId) =>
  PRODUCTS_RAW.filter((p) => p.shopId === shopId).map((p) => buildProduct(p));

export const getDemoProductById = (id) => {
  const raw = PRODUCTS_RAW.find((p) => p._id === id);
  return raw ? buildProduct(raw) : null;
};

// Merge demo items into a paginated list response. They go after the real ones,
// and only on the last page of real results, so that under "load more" every
// genuine shop, product and service is listed before any sample.
export const mergeList = (res, key, demoItems, params = {}) => {
  const data = res?.data || {};
  const real = data[key] || [];
  const pagination = data.pagination || { page: 1, pages: 1, total: real.length };
  const currentPage = Number(params.page) || 1;
  const isLastRealPage = currentPage >= (Number(pagination.pages) || 1);
  const extra = isLastRealPage ? demoItems : [];
  return {
    ...res,
    success: true,
    data: {
      ...data,
      [key]: [...real, ...extra], // real listings first; samples always trail
      pagination: { ...pagination, total: (pagination.total || 0) + demoItems.length },
    },
  };
};

// Run the real request, but never let a backend failure hide the demo data.
export const withFallback = async (request, fallback) => {
  try {
    return await request();
  } catch (err) {
    if (!DEMO_ENABLED) throw err;
    return fallback;
  }
};

// ── Services ───────────────────────────────────────────────────────────────
const CAT = {
  salon: 'Salon & Beauty', repair: 'Repair', tailoring: 'Tailoring', electrical: 'Electrical',
  plumbing: 'Plumbing', cleaning: 'Cleaning', tutoring: 'Tutoring', healthcare: 'Healthcare',
  fitness: 'Fitness', photography: 'Photography',
};

// `link` is either a demo shop id, or an independent provider { name, phone, area, offset }.
const S = (n, name, category, basePrice, discountPrice, durationMinutes, serviceType, photo, description, link) => ({
  _id: `demo-svc-${n}`,
  name, category, basePrice, discountPrice, durationMinutes, serviceType, description,
  images: [img(photo)],
  rating: 4.4 + ((n * 3) % 6) / 10,
  totalRatings: 30 + n * 23,
  totalBookings: 80 + n * 41,
  link,
});

const SERVICES_RAW = [
  S(1, 'Men’s Haircut & Beard Styling', 'salon', 450, 349, 45, 'visit_shop', 'photo-1599351431202-1e0f0137899a', 'Precision haircut, wash and beard shaping by a senior stylist.', 'demo-shop-11'),
  S(2, 'Hydra Facial & Clean-up', 'salon', 2499, 1799, 60, 'visit_shop', 'photo-1570172619644-dfd03ed5d881', 'Deep-cleansing hydra facial for glowing, hydrated skin.', 'demo-shop-11'),
  S(3, 'Bridal HD Makeup (Home Visit)', 'salon', 15000, 12499, 180, 'both', 'photo-1487412947147-5cebf100ffc2', 'HD bridal makeup, hairstyling and draping by our lead artist.', 'demo-shop-11'),
  S(4, 'Laptop Service & Repair', 'repair', 999, 799, 120, 'visit_shop', 'photo-1517336714731-489689fd1ca8', 'Diagnosis, cleaning, thermal paste, OS reinstall and hardware repair for all brands.', 'demo-shop-2'),
  S(5, 'Smartphone Screen Replacement', 'repair', 2999, 2499, 60, 'visit_shop', 'photo-1581092918056-0c4c3acd3789', 'Original-quality display replacement with 3-month warranty.', 'demo-shop-8'),
  S(6, 'Plumber – Leak & Tap Repair', 'plumbing', 399, 299, 60, 'home_service', 'photo-1585704032915-c3400ca199e7', 'Fix leaking taps, pipes, flush tanks and basin blockages. Verified plumber at your doorstep.',
    { name: 'Rajesh Pawar', phone: '+91 98221 47763', area: 'Kothrud', offset: [0.003, -0.007] }),
  S(7, 'Electrician – Wiring, Fan & Switch Repair', 'electrical', 349, 249, 60, 'home_service', 'photo-1621905251918-48416bd8575a', 'Fan installation, switchboard repair, MCB and wiring fixes by licensed electricians.',
    { name: 'Sunil Jadhav', phone: '+91 97633 20518', area: 'Deccan Gymkhana', offset: [-0.002, 0.004] }),
  S(8, 'AC Service & Gas Refill', 'repair', 1299, 899, 90, 'home_service', 'photo-1621905252507-b35492cc74b4', 'Jet-pump cleaning, cooling check and gas top-up for split & window ACs.',
    { name: 'CoolCare AC Services', phone: '+91 90110 88342', area: 'Aundh', offset: [0.009, 0.01] }),
  S(9, 'Full Home Deep Cleaning (2 BHK)', 'cleaning', 4999, 3799, 300, 'home_service', 'photo-1581578731548-c64695cc6952', 'Kitchen degreasing, bathroom descaling, floor scrubbing and dusting with eco-safe chemicals.',
    { name: 'SparkleHome Cleaners', phone: '+91 98909 61127', area: 'Baner', offset: [0.004, -0.012] }),
  S(10, 'Home Tuition – Maths & Science (Class 8–10)', 'tutoring', 4000, 3500, 60, 'both', 'photo-1503676260728-1c00da094a0b', 'CBSE/SSC board tutoring by an M.Sc. teacher with 12 years of experience. Monthly fee, 3 sessions a week.',
    { name: 'Priya Kulkarni', phone: '+91 98600 31459', area: 'Karve Nagar', offset: [-0.005, -0.006] }),
  S(11, 'Personal Fitness Training (Monthly)', 'fitness', 6000, 4999, 60, 'both', 'photo-1534438327276-14e5300c3a48', 'Customised workout and diet plan with a certified trainer, at your home or our studio.',
    { name: 'FitForge Studio', phone: '+91 97300 44871', area: 'Viman Nagar', offset: [-0.012, -0.002] }),
  S(12, 'Morning Yoga Batch (Monthly)', 'fitness', 2500, 1999, 60, 'visit_shop', 'photo-1544367567-0f2fcb009e0b', 'Hatha and Vinyasa yoga, 6 days a week, 6:30–7:30 AM.',
    { name: 'Prana Yoga Shala', phone: '+91 98231 77602', area: 'Model Colony', offset: [0.006, 0.008] }),
  S(13, 'Physiotherapy Session at Home', 'healthcare', 1200, 999, 45, 'home_service', 'photo-1576091160399-112ba8d25d1d', 'Back pain, knee pain and post-surgery rehab by a BPT-qualified physiotherapist.',
    { name: 'Dr. Aarti Deshmukh (BPT)', phone: '+91 99220 58314', area: 'Shivajinagar', offset: [0.01, -0.003] }),
  S(14, 'Blouse & Kurta Stitching', 'tailoring', 800, 650, 2880, 'visit_shop', 'photo-1558769132-cb1aea458c5e', 'Custom designer blouse, kurta and salwar stitching. Ready in 2 days.',
    { name: 'Sai Ladies Tailors', phone: '+91 98509 66231', area: 'Narayan Peth', offset: [0.005, 0.002] }),
  S(15, 'Birthday & Event Photography', 'photography', 8000, 6499, 240, 'home_service', 'photo-1452587925148-ce544e77e70d', '4-hour event coverage, 300+ edited photos and a highlight reel.',
    { name: 'Frame Stories Studio', phone: '+91 90960 25517', area: 'Kalyani Nagar', offset: [-0.01, 0.007] }),
];

const buildService = (raw, params) => {
  const { link, ...svc } = raw;
  const base = {
    ...svc,
    categoryDetails: { name: CAT[svc.category], slug: svc.category, icon: svc.category },
    isActive: true,
    verificationStatus: 'approved',
    tags: [svc.category],
    isDemo: true,
  };
  if (typeof link === 'string') {
    const shop = buildShop(SHOPS_RAW.find((s) => s._id === link), params);
    return {
      ...base,
      shop: {
        _id: shop._id, name: shop.name, address: shop.address, location: shop.location,
        contactNumber: shop.contactNumber, rating: shop.rating,
      },
      owner: { fullName: shop.name },
      location: shop.location,
      address: shop.address,
      contactNumber: shop.contactNumber,
      email: shop.email,
      distance: shop.distance,
    };
  }
  const pos = { lat: anchor.lat + link.offset[0], lng: anchor.lng + link.offset[1] };
  return {
    ...base,
    shop: null,
    owner: { fullName: link.name },
    location: { type: 'Point', coordinates: [pos.lng, pos.lat] },
    address: { street: link.area, city: 'Pune', state: 'Maharashtra', country: 'India' },
    contactNumber: link.phone,
    distance: Number(haversineKm(anchor, pos).toFixed(1)),
  };
};

export const getDemoServices = (params = {}) => {
  if (!DEMO_ENABLED) return [];
  setAnchor(params);
  const q = params.q || params.search;
  return SERVICES_RAW
    .filter((s) => !params.category || s.category === params.category)
    .filter((s) => matches(`${s.name} ${s.description} ${s.category}`, q))
    .map((s) => buildService(s, params));
};

export const getDemoShopServices = (shopId) =>
  SERVICES_RAW.filter((s) => s.link === shopId).map((s) => buildService(s));

export const getDemoServiceById = (id) => {
  const raw = SERVICES_RAW.find((s) => s._id === id);
  return raw ? buildService(raw) : null;
};

// Hourly slots 10:00–19:00 for any date.
export const getDemoSlots = () => {
  const pad = (x) => String(x).padStart(2, '0');
  return Array.from({ length: 9 }, (_, i) => ({
    start: `${pad(10 + i)}:00`, end: `${pad(11 + i)}:00`, available: true,
  }));
};
