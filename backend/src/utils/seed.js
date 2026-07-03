/**
 * Seeds the database with an admin user, sample zones, areas, rate cards,
 * and a delivery agent so the app is immediately usable after setup.
 *
 * Usage: npm run seed
 */
require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../config/db');

const User = require('../models/User');
const Zone = require('../models/Zone');
const Area = require('../models/Area');
const RateCard = require('../models/RateCard');

const ROLES = require('../constants/roles');
const { ORDER_TYPE, ZONE_RELATION } = require('../constants/orderStatus');

const seed = async () => {
  await connectDB();

  console.log('Clearing existing collections...');
  await Promise.all([
    User.deleteMany({}),
    Zone.deleteMany({}),
    Area.deleteMany({}),
    RateCard.deleteMany({}),
  ]);

  console.log('Creating admin user...');
  await User.create({
    name: 'System Admin',
    email: 'admin@lastmile.com',
    password: 'Admin@123',
    phone: '9999999999',
    role: ROLES.ADMIN,
  });

  console.log('Creating zones...');
  const [zoneNorth, zoneSouth] = await Zone.create([
    { name: 'North Zone', code: 'NORTH', description: 'Northern service area' },
    { name: 'South Zone', code: 'SOUTH', description: 'Southern service area' },
  ]);

  console.log('Creating areas...');
  await Area.create([
    {
      name: 'Gomti Nagar',
      pincode: '226010',
      city: 'Lucknow',
      state: 'Uttar Pradesh',
      zone: zoneNorth._id,
      coordinates: { lat: 26.8467, lng: 81.0079 },
    },
    {
      name: 'Hazratganj',
      pincode: '226001',
      city: 'Lucknow',
      state: 'Uttar Pradesh',
      zone: zoneNorth._id,
      coordinates: { lat: 26.85, lng: 80.95 },
    },
    {
      name: 'Koramangala',
      pincode: '560034',
      city: 'Bengaluru',
      state: 'Karnataka',
      zone: zoneSouth._id,
      coordinates: { lat: 12.9352, lng: 77.6146 },
    },
  ]);

  console.log('Creating agent...');
  await User.create({
    name: 'Demo Agent',
    email: 'agent@lastmile.com',
    password: 'Agent@123',
    phone: '8888888888',
    role: ROLES.AGENT,
    assignedZone: zoneNorth._id,
    currentLocation: { lat: 26.8467, lng: 81.0079 },
  });

  console.log('Creating demo customer...');
  await User.create({
    name: 'Demo Customer',
    email: 'customer@lastmile.com',
    password: 'Customer@123',
    phone: '7777777777',
    role: ROLES.CUSTOMER,
  });

  console.log('Creating rate cards (global fallback cards, fromZone: null)...');
  await RateCard.create([
    {
      orderType: ORDER_TYPE.B2C,
      zoneRelation: ZONE_RELATION.INTRA_ZONE,
      fromZone: null,
      baseFare: 40,
      baseWeightKg: 1,
      perKgRate: 15,
      codChargeType: 'FLAT',
      codChargeValue: 20,
      codMinCharge: 20,
    },
    {
      orderType: ORDER_TYPE.B2C,
      zoneRelation: ZONE_RELATION.INTER_ZONE,
      fromZone: null,
      baseFare: 70,
      baseWeightKg: 1,
      perKgRate: 22,
      codChargeType: 'FLAT',
      codChargeValue: 30,
      codMinCharge: 30,
    },
    {
      orderType: ORDER_TYPE.B2B,
      zoneRelation: ZONE_RELATION.INTRA_ZONE,
      fromZone: null,
      baseFare: 60,
      baseWeightKg: 5,
      perKgRate: 12,
      codChargeType: 'PERCENTAGE',
      codChargeValue: 1.5,
      codMinCharge: 15,
    },
    {
      orderType: ORDER_TYPE.B2B,
      zoneRelation: ZONE_RELATION.INTER_ZONE,
      fromZone: null,
      baseFare: 100,
      baseWeightKg: 5,
      perKgRate: 18,
      codChargeType: 'PERCENTAGE',
      codChargeValue: 1.5,
      codMinCharge: 20,
    },
  ]);

  console.log('Seed complete.');
  console.log('Admin login:    admin@lastmile.com / Admin@123');
  console.log('Agent login:    agent@lastmile.com / Agent@123');
  console.log('Customer login: customer@lastmile.com / Customer@123');

  await mongoose.connection.close();
  process.exit(0);
};

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
