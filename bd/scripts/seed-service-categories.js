import mongoose from 'mongoose';
import dotenv from 'dotenv';
import ServiceCategory from '../src/models/ServiceCategory.js';

dotenv.config({ path: './.env' });

const mongoURI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/shopnear';

const initialCategories = [
  { name: 'Salon', slug: 'salon', icon: 'salon', description: 'Hair cut, shaving, facial, and grooming services' },
  { name: 'Repair', slug: 'repair', icon: 'repair', description: 'Appliance, gadget, and general repair services' },
  { name: 'Tailoring', slug: 'tailoring', icon: 'tailoring', description: 'Stitching, altering, and dressmaking services' },
  { name: 'Electrical', slug: 'electrical', icon: 'electrical', description: 'Electrical installations, repairs, and wiring' },
  { name: 'Plumbing', slug: 'plumbing', icon: 'plumbing', description: 'Pipe leak repairs, cleaning, and fittings' },
  { name: 'Cleaning', slug: 'cleaning', icon: 'cleaning', description: 'Home, office, sofa, and kitchen deep cleaning' },
  { name: 'Tutoring', slug: 'tutoring', icon: 'tutoring', description: 'Academic coaching, programming, languages, and skills' },
  { name: 'Healthcare', slug: 'healthcare', icon: 'healthcare', description: 'Physiotherapy, home nursing, and health checkups' },
  { name: 'Fitness', slug: 'fitness', icon: 'fitness', description: 'Personal trainer, yoga, and gymnastics coaching' },
  { name: 'Photography', slug: 'photography', icon: 'photography', description: 'Event, wedding, outdoor, and product photography' },
  { name: 'Other', slug: 'other', icon: 'other', description: 'Miscellaneous local professional services' }
];

async function seed() {
  console.log('Connecting to MongoDB at:', mongoURI);
  await mongoose.connect(mongoURI, {
    serverSelectionTimeoutMS: 5000
  });
  console.log('Connected!');

  for (const cat of initialCategories) {
    const exists = await ServiceCategory.findOne({ slug: cat.slug });
    if (!exists) {
      await ServiceCategory.create(cat);
      console.log(`Successfully seeded category: ${cat.name}`);
    } else {
      console.log(`Category already exists: ${cat.name}`);
    }
  }

  console.log('Seeding complete!');
  await mongoose.connection.close();
  console.log('Connection closed.');
}

seed().catch((err) => {
  console.error('Seeding failed:', err);
  process.exit(1);
});
