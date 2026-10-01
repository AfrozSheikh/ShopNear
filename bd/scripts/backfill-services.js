import mongoose from 'mongoose';
import dotenv from 'dotenv';

dotenv.config();

const mongoURI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/shopnear';

async function run() {
  console.log('Connecting to MongoDB at:', mongoURI);
  await mongoose.connect(mongoURI, {
    serverSelectionTimeoutMS: 5000
  });
  console.log('Connected!');

  // Define temporary schema to avoid mongoose issues
  const serviceSchema = new mongoose.Schema({}, { strict: false });
  const Service = mongoose.model('Service', serviceSchema);

  // Update status for all services that don't have it
  const result = await Service.updateMany(
    { status: { $exists: false } },
    { $set: { status: 'approved' } }
  );

  console.log('Backfill complete! Matching/Modified documents:', result.matchedCount, '/', result.modifiedCount);
  
  // Print all services to verify
  const services = await Service.find({});
  console.log(`Total services in DB: ${services.length}`);
  services.forEach(s => {
    console.log(`- Service Name: ${s.get('name')}, Status: ${s.get('status')}`);
  });

  await mongoose.connection.close();
  console.log('Connection closed.');
}

run().catch(console.error);
