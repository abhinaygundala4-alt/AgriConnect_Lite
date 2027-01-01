import bcrypt from 'bcryptjs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { connectDB, disconnectDB } from './config/db.js';
import { Crop } from './models/Crop.js';
import { Order } from './models/Order.js';
import { User } from './models/User.js';

function daysAgo(days) {
  const date = new Date();
  date.setDate(date.getDate() - days);
  date.setHours(0, 0, 0, 0);
  return date;
}

export async function seedDatabase({ quiet = false } = {}) {
  const existingUsers = await User.countDocuments();
  if (existingUsers > 0) {
    if (!quiet) {
      console.log('[Seed] Database already contains data. Skipping seed.');
    }
    return { skipped: true };
  }

  const demoPasswordHash = await bcrypt.hash('Demo@123', 10);

  const [ramesh, lakshmi, ananya, karthik] = await User.insertMany([
    {
      name: 'Ramesh Patel',
      email: 'ramesh@farm.test',
      passwordHash: demoPasswordHash,
      role: 'farmer',
      location: 'Nashik, Maharashtra',
    },
    {
      name: 'Lakshmi Devi',
      email: 'lakshmi@farm.test',
      passwordHash: demoPasswordHash,
      role: 'farmer',
      location: 'Guntur, Andhra Pradesh',
    },
    {
      name: 'Ananya Sharma',
      email: 'ananya@buyer.test',
      passwordHash: demoPasswordHash,
      role: 'buyer',
      location: 'Pune, Maharashtra',
    },
    {
      name: 'Karthik Reddy',
      email: 'karthik@buyer.test',
      passwordHash: demoPasswordHash,
      role: 'buyer',
      location: 'Hyderabad, Telangana',
    },
  ]);

  const crops = await Crop.insertMany([
    {
      title: 'Organic Nashik Red Onions',
      category: 'vegetable',
      pricePerKg: 32,
      availableQtyKg: 450,
      harvestDate: daysAgo(2),
      location: 'Nashik, Maharashtra',
      farmer: ramesh._id,
      status: 'available',
    },
    {
      title: 'Sharbati Wheat Grain',
      category: 'grain',
      pricePerKg: 44,
      availableQtyKg: 800,
      harvestDate: daysAgo(12),
      location: 'Nashik, Maharashtra',
      farmer: ramesh._id,
      status: 'available',
    },
    {
      title: 'Alphonso Mangoes (Grade A)',
      category: 'fruit',
      pricePerKg: 185,
      availableQtyKg: 120,
      harvestDate: daysAgo(1),
      location: 'Ratnagiri, Maharashtra',
      farmer: ramesh._id,
      status: 'available',
    },
    {
      title: 'Guntur Sona Masoori Rice',
      category: 'grain',
      pricePerKg: 62,
      availableQtyKg: 600,
      harvestDate: daysAgo(18),
      location: 'Guntur, Andhra Pradesh',
      farmer: lakshmi._id,
      status: 'available',
    },
    {
      title: 'Unpolished Toor Dal',
      category: 'pulse',
      pricePerKg: 128,
      availableQtyKg: 240,
      harvestDate: daysAgo(9),
      location: 'Guntur, Andhra Pradesh',
      farmer: lakshmi._id,
      status: 'available',
    },
    {
      title: 'Farm Fresh Vine Tomatoes',
      category: 'vegetable',
      pricePerKg: 28,
      availableQtyKg: 180,
      harvestDate: daysAgo(1),
      location: 'Guntur, Andhra Pradesh',
      farmer: lakshmi._id,
      status: 'available',
    },
    {
      title: 'Sun-Dried Turmeric Fingers',
      category: 'other',
      pricePerKg: 160,
      availableQtyKg: 95,
      harvestDate: daysAgo(15),
      location: 'Guntur, Andhra Pradesh',
      farmer: lakshmi._id,
      status: 'available',
    },
    {
      title: 'Green Moong Dal Whole',
      category: 'pulse',
      pricePerKg: 112,
      availableQtyKg: 0,
      harvestDate: daysAgo(25),
      location: 'Nashik, Maharashtra',
      farmer: ramesh._id,
      status: 'sold_out',
    },
  ]);

  const [onions, , mangoes, rice, , tomatoes] = crops;

  await Order.insertMany([
    {
      crop: onions._id,
      cropTitle: onions.title,
      cropCategory: onions.category,
      cropLocation: onions.location,
      buyer: ananya._id,
      farmer: ramesh._id,
      quantityKg: 25,
      unitPrice: onions.pricePerKg,
      totalPrice: Number((onions.pricePerKg * 25).toFixed(2)),
      status: 'pending',
    },
    {
      crop: mangoes._id,
      cropTitle: mangoes.title,
      cropCategory: mangoes.category,
      cropLocation: mangoes.location,
      buyer: ananya._id,
      farmer: ramesh._id,
      quantityKg: 10,
      unitPrice: mangoes.pricePerKg,
      totalPrice: Number((mangoes.pricePerKg * 10).toFixed(2)),
      status: 'accepted',
    },
    {
      crop: rice._id,
      cropTitle: rice.title,
      cropCategory: rice.category,
      cropLocation: rice.location,
      buyer: karthik._id,
      farmer: lakshmi._id,
      quantityKg: 50,
      unitPrice: rice.pricePerKg,
      totalPrice: Number((rice.pricePerKg * 50).toFixed(2)),
      status: 'delivered',
    },
    {
      crop: tomatoes._id,
      cropTitle: tomatoes.title,
      cropCategory: tomatoes.category,
      cropLocation: tomatoes.location,
      buyer: karthik._id,
      farmer: lakshmi._id,
      quantityKg: 15,
      unitPrice: tomatoes.pricePerKg,
      totalPrice: Number((tomatoes.pricePerKg * 15).toFixed(2)),
      status: 'pending',
    },
    {
      crop: onions._id,
      cropTitle: onions.title,
      cropCategory: onions.category,
      cropLocation: onions.location,
      buyer: ananya._id,
      farmer: ramesh._id,
      quantityKg: 20,
      unitPrice: onions.pricePerKg,
      totalPrice: Number((onions.pricePerKg * 20).toFixed(2)),
      status: 'delivered',
    },
  ]);

  if (!quiet) {
    console.log('[Seed] Created 4 users, 8 crops, and 5 sample orders.');
    console.log('[Seed] Demo farmer: ramesh@farm.test / Demo@123');
    console.log('[Seed] Demo buyer:  ananya@buyer.test / Demo@123');
  }

  return { skipped: false };
}

const isDirectRun =
  process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isDirectRun) {
  (async () => {
    try {
      await connectDB();
      await seedDatabase();
    } catch (err) {
      console.error('[Seed] Failed:', err.message);
      process.exitCode = 1;
    } finally {
      await disconnectDB();
    }
  })();
}
