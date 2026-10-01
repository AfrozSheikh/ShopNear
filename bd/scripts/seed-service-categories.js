import mongoose from 'mongoose';
import dotenv from 'dotenv';
import ServiceCategory from '../src/models/ServiceCategory.js';
import { DEFAULT_SERVICE_CATEGORIES } from '../src/config/serviceCategories.js';

dotenv.config({ path: './.env' });

const mongoURI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/shopnear';

const initialCategories = DEFAULT_SERVICE_CATEGORIES;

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
