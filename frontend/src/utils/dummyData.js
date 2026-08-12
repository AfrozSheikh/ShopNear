// Dummy data for ShopNear frontend demonstration with 15 shops, 15 services, and products

export const DUMMY_SHOPS = [
  {
    _id: 'dummy_shop_1',
    name: 'Fresh & Fast Grocery (Demo)',
    description: 'Your neighborhood trusted store for fresh daily essentials, kitchen staples, organic snacks, and beverages. Fast home delivery within 30 minutes.',
    businessCategory: 'grocery',
    businessType: 'hybrid',
    rating: 4.8,
    reviews: [
      { userName: 'Aarav Mehta', rating: 5, comment: 'Super fast delivery and fresh milk!' },
      { userName: 'Priya Sharma', rating: 4, comment: 'Good quality items, very convenient.' }
    ],
    contactNumber: '+91 98765 43210',
    isDeliveryAvailable: true,
    isDummy: true,
    address: { street: '45, Link Road, near Metro Station', city: 'Delhi', state: 'Delhi', zipCode: '110001' },
    images: [{ url: 'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=800&q=80' }]
  },
  {
    _id: 'dummy_shop_2',
    name: 'Elite Grooming Salon (Demo)',
    description: 'Premium hair styling, relaxing massage therapies, facials, and grooming services by certified experts. Pamper yourself with the best care.',
    businessCategory: 'salon',
    businessType: 'service_center',
    rating: 4.9,
    reviews: [{ userName: 'Rohan Sen', rating: 5, comment: 'Excellent salon! Very neat and professional staff.' }],
    contactNumber: '+91 98765 43211',
    isDeliveryAvailable: false,
    isDummy: true,
    address: { street: '12, Crescent Heights, Sector 4', city: 'Delhi', state: 'Delhi', zipCode: '110002' },
    images: [{ url: 'https://images.unsplash.com/photo-1560066984-138dadb4c035?auto=format&fit=crop&w=800&q=80' }]
  },
  {
    _id: 'dummy_shop_3',
    name: 'Spark & Wire Electronics (Demo)',
    description: 'Get the latest smart gadgets, mobile accessories, audio hardware, and home appliances. Live demo available in store.',
    businessCategory: 'electronics',
    businessType: 'retail_store',
    rating: 4.6,
    reviews: [{ userName: 'Neha Goel', rating: 5, comment: 'Got my headphones at a great price here!' }],
    contactNumber: '+91 98765 43212',
    isDeliveryAvailable: true,
    isDummy: true,
    address: { street: 'G-3, Electronic Plaza', city: 'Delhi', state: 'Delhi', zipCode: '110003' },
    images: [{ url: 'https://images.unsplash.com/photo-1531297484001-80022131f5a1?auto=format&fit=crop&w=800&q=80' }]
  },
  {
    _id: 'dummy_shop_4',
    name: 'Urban Threads (Demo)',
    description: 'Explore trendy apparel, stylish cotton shirts, premium denim, and active footwear. Always keeping your style statement fresh.',
    businessCategory: 'fashion',
    businessType: 'retail_store',
    rating: 4.7,
    reviews: [{ userName: 'Aditya Das', rating: 4, comment: 'Amazing selection of shirts and summer jackets.' }],
    contactNumber: '+91 98765 43213',
    isDeliveryAvailable: true,
    isDummy: true,
    address: { street: 'Shop 104, Fashion Arcade', city: 'Delhi', state: 'Delhi', zipCode: '110004' },
    images: [{ url: 'https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=800&q=80' }]
  },
  {
    _id: 'dummy_shop_5',
    name: 'Organic Greens Market (Demo)',
    description: 'Fresh farm-to-table vegetables, fresh fruits, organic greens, and fresh herbs sourced locally.',
    businessCategory: 'vegetables_fruits',
    businessType: 'retail_store',
    rating: 4.8,
    reviews: [{ userName: 'Karan Malhotra', rating: 5, comment: 'Love their fresh hydroponic greens!' }],
    contactNumber: '+91 98765 43214',
    isDeliveryAvailable: true,
    isDummy: true,
    address: { street: 'Booth 12, Main Mandi', city: 'Delhi', state: 'Delhi', zipCode: '110005' },
    images: [{ url: 'https://images.unsplash.com/photo-1573244514399-74a87d464850?auto=format&fit=crop&w=800&q=80' }]
  },
  {
    _id: 'dummy_shop_6',
    name: 'Dairy Delight (Demo)',
    description: 'Fresh milk, organic butter, paneer, ghee, and high-quality cheese products prepared daily.',
    businessCategory: 'dairy',
    businessType: 'retail_store',
    rating: 4.7,
    reviews: [{ userName: 'Suman Roy', rating: 5, comment: 'Best paneer in this area, so soft!' }],
    contactNumber: '+91 98765 43215',
    isDeliveryAvailable: true,
    isDummy: true,
    address: { street: 'Shop 5, Dairy Colony', city: 'Delhi', state: 'Delhi', zipCode: '110006' },
    images: [{ url: 'https://images.unsplash.com/photo-1550583724-b2692b85b150?auto=format&fit=crop&w=800&q=80' }]
  },
  {
    _id: 'dummy_shop_7',
    name: 'City Meds Pharmacy (Demo)',
    description: 'Licensed pharmacy offering prescription medicines, wellness supplements, personal hygiene, and first-aid kits.',
    businessCategory: 'pharmacy',
    businessType: 'retail_store',
    rating: 4.9,
    reviews: [{ userName: 'Deepak Gupta', rating: 5, comment: 'Very helpful staff, medicines are always in stock.' }],
    contactNumber: '+91 98765 43216',
    isDeliveryAvailable: true,
    isDummy: true,
    address: { street: 'A-12, Health Street', city: 'Delhi', state: 'Delhi', zipCode: '110007' },
    images: [{ url: 'https://images.unsplash.com/photo-1586015555751-63bb77f4322a?auto=format&fit=crop&w=800&q=80' }]
  },
  {
    _id: 'dummy_shop_8',
    name: 'Sweet Treats Bakery (Demo)',
    description: 'Freshly baked artisanal cakes, cookies, puff pastries, milk breads, and custom party sweets.',
    businessCategory: 'bakery',
    businessType: 'retail_store',
    rating: 4.8,
    reviews: [{ userName: 'Ananya Sen', rating: 5, comment: 'Their chocolate truffle cake is out of this world!' }],
    contactNumber: '+91 98765 43217',
    isDeliveryAvailable: true,
    isDummy: true,
    address: { street: 'Sweet Lane, Near Central Park', city: 'Delhi', state: 'Delhi', zipCode: '110008' },
    images: [{ url: 'https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=800&q=80' }]
  },
  {
    _id: 'dummy_shop_9',
    name: 'Hardware Hub & Tools (Demo)',
    description: 'Your reliable spot for home improvement tools, electrical fixtures, bath fittings, and general hardware equipment.',
    businessCategory: 'hardware',
    businessType: 'hybrid',
    rating: 4.5,
    reviews: [{ userName: 'Vijay Kumar', rating: 4, comment: 'Good variety of tools and pipes.' }],
    contactNumber: '+91 98765 43218',
    isDeliveryAvailable: true,
    isDummy: true,
    address: { street: 'Shop 8, Industrial Market', city: 'Delhi', state: 'Delhi', zipCode: '110009' },
    images: [{ url: 'https://images.unsplash.com/photo-1534224039826-c7a0eda0e6b3?auto=format&fit=crop&w=800&q=80' }]
  },
  {
    _id: 'dummy_shop_10',
    name: 'Book Haven & Stationery (Demo)',
    description: 'School textbooks, office stationery supplies, art kits, writing journals, and popular novels.',
    businessCategory: 'stationery',
    businessType: 'retail_store',
    rating: 4.7,
    reviews: [{ userName: 'Pooja Nair', rating: 5, comment: 'Extremely neat and all sketchbooks are available.' }],
    contactNumber: '+91 98765 43219',
    isDeliveryAvailable: true,
    isDummy: true,
    address: { street: 'Opposite Government School, Main Road', city: 'Delhi', state: 'Delhi', zipCode: '110010' },
    images: [{ url: 'https://images.unsplash.com/photo-1506880018603-83d5b814b5a6?auto=format&fit=crop&w=800&q=80' }]
  },
  {
    _id: 'dummy_shop_11',
    name: 'Comfort Furniture (Demo)',
    description: 'Quality wooden beds, sofas, study tables, and designer chairs. Elevate your living room aesthetics.',
    businessCategory: 'furniture',
    businessType: 'retail_store',
    rating: 4.6,
    reviews: [{ userName: 'Amitabh Saxena', rating: 5, comment: 'Delivered a highly robust study desk.' }],
    contactNumber: '+91 98765 43220',
    isDeliveryAvailable: true,
    isDummy: true,
    address: { street: 'Block D, Furniture Hub', city: 'Delhi', state: 'Delhi', zipCode: '110011' },
    images: [{ url: 'https://images.unsplash.com/photo-1524758631624-e2822e304c36?auto=format&fit=crop&w=800&q=80' }]
  },
  {
    _id: 'dummy_shop_12',
    name: 'Gym & Fitness Mart (Demo)',
    description: 'Home gym weights, resistance bands, yoga mats, organic protein supplements, and active tracking bands.',
    businessCategory: 'other',
    businessType: 'retail_store',
    rating: 4.8,
    reviews: [{ userName: 'Sahil Kapoor', rating: 5, comment: 'Verified supplements and authentic dumbbells.' }],
    contactNumber: '+91 98765 43221',
    isDeliveryAvailable: true,
    isDummy: true,
    address: { street: 'Fitness Road, Sector 8', city: 'Delhi', state: 'Delhi', zipCode: '110012' },
    images: [{ url: 'https://images.unsplash.com/photo-1517838277536-f5f99be501cd?auto=format&fit=crop&w=800&q=80' }]
  },
  {
    _id: 'dummy_shop_13',
    name: 'Mobile Hub & Access (Demo)',
    description: 'Premium phone covers, fast chargers, powerbanks, screen guards, and gadget repair solutions.',
    businessCategory: 'other',
    businessType: 'service_center',
    rating: 4.5,
    reviews: [{ userName: 'Vikram Joshi', rating: 5, comment: 'Changed my display screen in under 2 hours!' }],
    contactNumber: '+91 98765 43222',
    isDeliveryAvailable: true,
    isDummy: true,
    address: { street: 'Shop 22, Telecom Mall', city: 'Delhi', state: 'Delhi', zipCode: '110013' },
    images: [{ url: 'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?auto=format&fit=crop&w=800&q=80' }]
  },
  {
    _id: 'dummy_shop_14',
    name: 'Prestige Jewellery (Demo)',
    description: 'Exquisite silver ornaments, fashion jewellery, rings, and handcrafted designer necklaces.',
    businessCategory: 'other',
    businessType: 'retail_store',
    rating: 4.8,
    reviews: [{ userName: 'Lata Rawat', rating: 5, comment: 'Beautiful designs and very polite behaviour.' }],
    contactNumber: '+91 98765 43223',
    isDeliveryAvailable: true,
    isDummy: true,
    address: { street: 'Vardhman Jewel Market', city: 'Delhi', state: 'Delhi', zipCode: '110014' },
    images: [{ url: 'https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?auto=format&fit=crop&w=800&q=80' }]
  },
  {
    _id: 'dummy_shop_15',
    name: 'Green Life Ayurveda (Demo)',
    description: 'Herbal extracts, natural health drinks, skin-safe organic face packs, and organic beauty wellness products.',
    businessCategory: 'other',
    businessType: 'retail_store',
    rating: 4.7,
    reviews: [{ userName: 'Nikhil Tyagi', rating: 5, comment: 'Authentic products, solved my digestion issues.' }],
    contactNumber: '+91 98765 43224',
    isDeliveryAvailable: true,
    isDummy: true,
    address: { street: 'Shop 9, Herbal Complex', city: 'Delhi', state: 'Delhi', zipCode: '110015' },
    images: [{ url: 'https://images.unsplash.com/photo-1608571423902-eed4a5ad8108?auto=format&fit=crop&w=800&q=80' }]
  }
];

export const DUMMY_SERVICES = [
  {
    _id: 'dummy_svc_1',
    name: 'AC Servicing & Rapid Repair (Demo)',
    description: 'Complete air conditioner inspection, filter cleaning, gas leakage checking, and troubleshooting by top-rated technicians.',
    basePrice: 599,
    discountPrice: 499,
    durationMinutes: 60,
    category: 'repair',
    rating: 4.8,
    isDummy: true,
    images: [{ url: 'https://images.unsplash.com/photo-1581092921461-eab62e97a780?auto=format&fit=crop&w=800&q=80' }],
    shop: 'dummy_shop_1',
    categoryDetails: { icon: 'repair', label: 'Repair' }
  },
  {
    _id: 'dummy_svc_2',
    name: 'Relaxing Spa & Massage Therapy (Demo)',
    description: 'De-stress with a full-body traditional massage using aroma oils. Promotes relaxation, relieves muscle tension, and improves blood circulation.',
    basePrice: 1599,
    discountPrice: 1299,
    durationMinutes: 90,
    category: 'salon',
    rating: 4.9,
    isDummy: true,
    images: [{ url: 'https://images.unsplash.com/photo-1540555700478-4be289fbecef?auto=format&fit=crop&w=800&q=80' }],
    shop: 'dummy_shop_2',
    categoryDetails: { icon: 'salon', label: 'Salon' }
  },
  {
    _id: 'dummy_svc_3',
    name: 'Men Haircut & Styling Session (Demo)',
    description: 'Get a clean cut, premium trim, hair wash, and professional beard setting customized to your face shape.',
    basePrice: 299,
    discountPrice: 249,
    durationMinutes: 45,
    category: 'salon',
    rating: 4.7,
    isDummy: true,
    images: [{ url: 'https://images.unsplash.com/photo-1503951914875-452162b0f3f1?auto=format&fit=crop&w=800&q=80' }],
    shop: 'dummy_shop_2',
    categoryDetails: { icon: 'salon', label: 'Salon' }
  },
  {
    _id: 'dummy_svc_4',
    name: 'Kitchen & Appliance Deep Clean (Demo)',
    description: 'Thorough cleaning of exhaust chimney, stove grills, countertops, wall tiles, and kitchen cabinets by specialized team.',
    basePrice: 1299,
    discountPrice: 1099,
    durationMinutes: 120,
    category: 'cleaning',
    rating: 4.9,
    isDummy: true,
    images: [{ url: 'https://images.unsplash.com/photo-1581578731548-c64695cc6952?auto=format&fit=crop&w=800&q=80' }],
    shop: 'dummy_shop_1',
    categoryDetails: { icon: 'cleaning', label: 'Cleaning' }
  },
  {
    _id: 'dummy_svc_5',
    name: 'Yoga & Meditation Personal Coach (Demo)',
    description: 'Personalized 1-on-1 yoga and breathwork sessions to boost agility, strength, and inner peace.',
    basePrice: 800,
    discountPrice: 650,
    durationMinutes: 60,
    category: 'fitness',
    rating: 4.8,
    isDummy: true,
    images: [{ url: 'https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?auto=format&fit=crop&w=800&q=80' }],
    shop: 'dummy_shop_12',
    categoryDetails: { icon: 'fitness', label: 'Fitness' }
  },
  {
    _id: 'dummy_svc_6',
    name: 'Professional Portrait Photography (Demo)',
    description: 'Artistic indoor or outdoor portrait photoshoot, includes 10 fully retouched high-resolution digital copies.',
    basePrice: 2499,
    discountPrice: 1999,
    durationMinutes: 90,
    category: 'other',
    rating: 4.9,
    isDummy: true,
    images: [{ url: 'https://images.unsplash.com/photo-1526047932273-341f2a7631f9?auto=format&fit=crop&w=800&q=80' }],
    shop: 'dummy_shop_2',
    categoryDetails: { icon: 'photography', label: 'Photography' }
  },
  {
    _id: 'dummy_svc_7',
    name: 'Home Electrical Repair & Check (Demo)',
    description: 'Testing of main power circuit panel, replacement of damaged switches, wire runs, and short circuit troubleshooting.',
    basePrice: 450,
    discountPrice: 399,
    durationMinutes: 45,
    category: 'repair',
    rating: 4.6,
    isDummy: true,
    images: [{ url: 'https://images.unsplash.com/photo-1621905251189-08b45d6a269e?auto=format&fit=crop&w=800&q=80' }],
    shop: 'dummy_shop_9',
    categoryDetails: { icon: 'electrical', label: 'Electrical' }
  },
  {
    _id: 'dummy_svc_8',
    name: 'Plumbing Leak Detection & Fix (Demo)',
    description: 'Repairing broken pipe joints, tap replacements, flush tank repairs, and clog removals in bathrooms or kitchens.',
    basePrice: 350,
    discountPrice: 299,
    durationMinutes: 40,
    category: 'repair',
    rating: 4.7,
    isDummy: true,
    images: [{ url: 'https://images.unsplash.com/photo-1504328345606-18bbc8c9d7d1?auto=format&fit=crop&w=800&q=80' }],
    shop: 'dummy_shop_9',
    categoryDetails: { icon: 'plumbing', label: 'Plumbing' }
  },
  {
    _id: 'dummy_svc_9',
    name: 'Custom Tailoring & Blouse Stitching (Demo)',
    description: 'Designer blouse cutting, stitching, and custom alterations by highly experienced tailoring masters.',
    basePrice: 899,
    discountPrice: 799,
    durationMinutes: 120,
    category: 'other',
    rating: 4.8,
    isDummy: true,
    images: [{ url: 'https://images.unsplash.com/photo-1525507119028-ed4c629a60a3?auto=format&fit=crop&w=800&q=80' }],
    shop: 'dummy_shop_4',
    categoryDetails: { icon: 'tailoring', label: 'Tailoring' }
  },
  {
    _id: 'dummy_svc_10',
    name: 'Home Math & Science Tutoring (Demo)',
    description: 'Intense 1-on-1 learning session for high school Math and Science, clarifying textbook concepts and resolving queries.',
    basePrice: 600,
    discountPrice: 500,
    durationMinutes: 60,
    category: 'other',
    rating: 4.9,
    isDummy: true,
    images: [{ url: 'https://images.unsplash.com/photo-1434030216411-0b793f4b4173?auto=format&fit=crop&w=800&q=80' }],
    shop: 'dummy_shop_10',
    categoryDetails: { icon: 'tutoring', label: 'Tutoring' }
  },
  {
    _id: 'dummy_svc_11',
    name: 'Premium SUV Exterior Car Wash (Demo)',
    description: 'Foam washing, underbody flushing, microfiber drying, and tire polish dressing. Leaves your car spotless.',
    basePrice: 699,
    discountPrice: 599,
    durationMinutes: 50,
    category: 'other',
    rating: 4.8,
    isDummy: true,
    images: [{ url: 'https://images.unsplash.com/photo-1607860108855-64acf2078ed9?auto=format&fit=crop&w=800&q=80' }],
    shop: 'dummy_shop_1',
    categoryDetails: { icon: 'other', label: 'Other' }
  },
  {
    _id: 'dummy_svc_12',
    name: 'Radiant Face Spa & Skin Treatment (Demo)',
    description: 'Deep pore clean, organic scrub, herbal steam, and soothing facial massage to restore your natural glow.',
    basePrice: 1200,
    discountPrice: 999,
    durationMinutes: 60,
    category: 'salon',
    rating: 4.9,
    isDummy: true,
    images: [{ url: 'https://images.unsplash.com/photo-1616394584738-fc6e612e71b9?auto=format&fit=crop&w=800&q=80' }],
    shop: 'dummy_shop_2',
    categoryDetails: { icon: 'salon', label: 'Salon' }
  },
  {
    _id: 'dummy_svc_13',
    name: 'Laptop Diagnostic & Fan Cleaning (Demo)',
    description: 'Thorough cleaning of laptop cooling fan, processor thermal paste replacement, and diagnostic checkup.',
    basePrice: 799,
    discountPrice: 699,
    durationMinutes: 45,
    category: 'repair',
    rating: 4.6,
    isDummy: true,
    images: [{ url: 'https://images.unsplash.com/photo-1591799264318-7e6ef8ddb7ea?auto=format&fit=crop&w=800&q=80' }],
    shop: 'dummy_shop_13',
    categoryDetails: { icon: 'repair', label: 'Repair' }
  },
  {
    _id: 'dummy_svc_14',
    name: 'Washing Machine Drum Fix (Demo)',
    description: 'Repairing drum bearings, resolving spinning noise issues, and replacing broken intake valves.',
    basePrice: 990,
    discountPrice: 890,
    durationMinutes: 90,
    category: 'repair',
    rating: 4.5,
    isDummy: true,
    images: [{ url: 'https://images.unsplash.com/photo-1582730147233-ac811214815e?auto=format&fit=crop&w=800&q=80' }],
    shop: 'dummy_shop_9',
    categoryDetails: { icon: 'repair', label: 'Repair' }
  },
  {
    _id: 'dummy_svc_15',
    name: 'Eco-Friendly Bed Pest Treatment (Demo)',
    description: 'Odorless spray treatment targeting bed bug hotspots, completely safe for toddlers and pets.',
    basePrice: 1500,
    discountPrice: 1350,
    durationMinutes: 100,
    category: 'cleaning',
    rating: 4.9,
    isDummy: true,
    images: [{ url: 'https://images.unsplash.com/photo-1615811361523-6bd03d7748e7?auto=format&fit=crop&w=800&q=80' }],
    shop: 'dummy_shop_1',
    categoryDetails: { icon: 'cleaning', label: 'Cleaning' }
  }
];

export const DUMMY_PRODUCTS = [
  // Shop 1 products (Grocery)
  {
    _id: 'dummy_prod_1',
    name: 'Organic Premium Basmati Rice (Demo)',
    description: 'Long grain, fluffy, aromatic premium basmati rice, aged to perfection. Perfect for biryani, pulao, and festive meals.',
    price: 120,
    mrp: 150,
    unit: 'kg',
    isInStock: true,
    isDummy: true,
    shop: 'dummy_shop_1',
    shopName: 'Fresh & Fast Grocery (Demo)',
    images: [{ url: 'https://images.unsplash.com/photo-1586201375761-83865001e31c?auto=format&fit=crop&w=800&q=80' }]
  },
  {
    _id: 'dummy_prod_2',
    name: 'Cold-Pressed Pure Coconut Oil (Demo)',
    description: '100% natural, unrefined cold-pressed coconut oil. Ideal for cooking, hair treatment, and skin nourishment.',
    price: 240,
    mrp: 299,
    unit: 'litre',
    isInStock: true,
    isDummy: true,
    shop: 'dummy_shop_1',
    shopName: 'Fresh & Fast Grocery (Demo)',
    images: [{ url: 'https://images.unsplash.com/photo-1614064641938-3bbee52942c7?auto=format&fit=crop&w=800&q=80' }]
  },
  {
    _id: 'dummy_prod_3',
    name: 'Farm Fresh Organic Eggs - Pack of 6 (Demo)',
    description: 'Locally sourced organic free-range brown eggs. High in protein and rich in nutrients.',
    price: 65,
    mrp: 80,
    unit: 'box',
    isInStock: true,
    isDummy: true,
    shop: 'dummy_shop_1',
    shopName: 'Fresh & Fast Grocery (Demo)',
    images: [{ url: 'https://images.unsplash.com/photo-1506976785307-8732e854ad03?auto=format&fit=crop&w=800&q=80' }]
  },

  // Shop 3 products (Electronics)
  {
    _id: 'dummy_prod_4',
    name: 'Pro Wireless Headset with ANC (Demo)',
    description: 'Active Noise Cancelling wireless bluetooth headphones. Crystal clear audio, deep bass, and comfortable 40-hour battery life.',
    price: 2999,
    mrp: 4999,
    unit: 'piece',
    isInStock: true,
    isDummy: true,
    shop: 'dummy_shop_3',
    shopName: 'Spark & Wire Electronics (Demo)',
    images: [{ url: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=800&q=80' }]
  },
  {
    _id: 'dummy_prod_5',
    name: 'Smart LED RGB Lamp (Demo)',
    description: 'App-controlled smart desk lamp with 16 million colors, voice control compatibility, and customizable timers.',
    price: 1299,
    mrp: 1999,
    unit: 'piece',
    isInStock: true,
    isDummy: true,
    shop: 'dummy_shop_3',
    shopName: 'Spark & Wire Electronics (Demo)',
    images: [{ url: 'https://images.unsplash.com/photo-1507646227500-4d389b0012be?auto=format&fit=crop&w=800&q=80' }]
  },

  // Shop 4 products (Fashion)
  {
    _id: 'dummy_prod_6',
    name: 'Classic Casual Denim Shirt (Demo)',
    description: '100% breathable organic cotton slim fit denim shirt. Easy styling, durable fabric, and tailored fit.',
    price: 899,
    mrp: 1499,
    unit: 'piece',
    isInStock: true,
    isDummy: true,
    shop: 'dummy_shop_4',
    shopName: 'Urban Threads (Demo)',
    images: [{ url: 'https://images.unsplash.com/photo-1541101767792-f9b2b1c4f127?auto=format&fit=crop&w=800&q=80' }]
  },
  {
    _id: 'dummy_prod_7',
    name: 'Premium Leather White Sneakers (Demo)',
    description: 'Premium leather white sneakers. Handcrafted leather upper with cushioned footbed for all-day comfort.',
    price: 1999,
    mrp: 2999,
    unit: 'pair',
    isInStock: true,
    isDummy: true,
    shop: 'dummy_shop_4',
    shopName: 'Urban Threads (Demo)',
    images: [{ url: 'https://images.unsplash.com/photo-1549298916-b41d501d3772?auto=format&fit=crop&w=800&q=80' }]
  }
];

export const isDummyId = (id) => id && id.startsWith('dummy_');

// Helper to assign Deterministic dynamic coordinates relative to user coordinates,
// ensuring the items are close enough to be inside the selected radius.
export const getDummyShopsWithLocation = (userLoc) => {
  const lat = userLoc?.lat || 28.6139;
  const lng = userLoc?.lng || 77.2090;
  return DUMMY_SHOPS.map((shop, i) => {
    // Offset each shop slightly around the user's location
    const angle = (i * 2 * Math.PI) / DUMMY_SHOPS.length;
    // Keep offset within 1-5 km (1 km is approx 0.009 degrees)
    const distKm = 1 + (i % 4) * 1.2;
    const offsetLat = (distKm / 111) * Math.sin(angle);
    const offsetLng = (distKm / (111 * Math.cos((lat * Math.PI) / 180))) * Math.cos(angle);
    
    return {
      ...shop,
      location: {
        type: 'Point',
        coordinates: [lng + offsetLng, lat + offsetLat]
      },
      distance: Math.round(distKm * 10) / 10
    };
  });
};

export const getDummyServicesWithLocation = (userLoc) => {
  const shops = getDummyShopsWithLocation(userLoc);
  return DUMMY_SERVICES.map(svc => {
    const shop = shops.find(s => s._id === svc.shop) || shops[0];
    return {
      ...svc,
      shop: shop,
      distance: shop.distance,
      location: shop.location
    };
  });
};

export const getDummyShop = (id) => {
  const shops = getDummyShopsWithLocation(null);
  return shops.find(shop => shop._id === id) || shops[0];
};

export const getDummyProductsForShop = (shopId) => DUMMY_PRODUCTS.filter(prod => prod.shop === shopId);

export const getDummyServicesForShop = (shopId) => DUMMY_SERVICES.filter(svc => svc.shop === shopId);

export const getDummyService = (id) => {
  const svcs = getDummyServicesWithLocation(null);
  return svcs.find(svc => svc._id === id) || svcs[0];
};

export const getDummyProduct = (id) => DUMMY_PRODUCTS.find(prod => prod._id === id) || DUMMY_PRODUCTS[0];
