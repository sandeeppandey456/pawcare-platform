// ==========================================
// PAWCARE - Server-only demo account seeds
// ==========================================
// This file is ONLY imported by server-side code (api/setup.js and
// scripts/init-turso.js). It is never bundled into the browser.
// The plaintext values here are the public demo credentials from the README;
// they are hashed with scrypt before they touch the database.

export const SEED_USERS = [
  {
    id: 'admin1', name: 'Super Admin', email: 'admin@pawcare.com', password: 'admin123',
    role: 'admin', avatar: 'AD', phone: '9999900000', city: 'Bangalore'
  },
  {
    id: 'vendor1', vendorId: 'VND-100001', name: 'PawStyle Studio', email: 'vendor@pawstyle.com',
    password: 'vendor123', role: 'vendor', avatar: 'PS', storeName: 'PawStyle Wearables & Gear',
    businessType: 'Wearables & Clothes', gstin: '29ABCDE1234F1Z5', payoutUpi: 'pawstyle@upi',
    phone: '9888877771', city: 'Bangalore'
  },
  {
    id: 'vendor2', vendorId: 'VND-100002', name: "Meera's Kitchen", email: 'meera@kitchen.com',
    password: 'vendor123', role: 'vendor', avatar: 'MK', storeName: "Meera's Pet Kitchen",
    businessType: 'Pet Food & Nutrition', gstin: '29XYZAB5678G2Z9', payoutUpi: 'meera@upi',
    phone: '9888877772', city: 'Bangalore'
  },
  {
    id: 'user1', name: 'Sandeep Kumar', email: 'sandeep@example.com', password: 'password123',
    role: 'user', avatar: 'SK', phone: '9876543210', city: 'Bangalore'
  },
  {
    id: 'user2', name: 'Priya Sharma', email: 'priya@example.com', password: 'password123',
    role: 'user', avatar: 'PS', phone: '9876543211', city: 'Mumbai'
  }
];
