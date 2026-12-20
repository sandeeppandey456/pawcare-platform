// ==========================================
// PAWCARE - Client-side demo accounts (offline / demo mode only)
// ==========================================
// Passwords are stored as SHA-256("pawcare:" + password) so the browser never
// holds plaintext credentials. These are public demo logins documented in the
// README; real authentication is performed by /api/auth when the backend is
// reachable.
//
// Demo credentials (for reference):
//   admin@pawcare.com     / admin123
//   vendor@pawstyle.com   / vendor123
//   meera@kitchen.com     / vendor123
//   sandeep@example.com   / password123
//   priya@example.com     / password123

export const DEMO_USERS = [
  {
    id: 'admin1', name: 'Super Admin', email: 'admin@pawcare.com',
    passwordHash: 'b55f21cd47e53cda224a29faf220d259e2cff9c944237744b1723224fce4086b',
    role: 'admin', avatar: 'AD', phone: '9999900000', city: 'Bangalore'
  },
  {
    id: 'vendor1', vendorId: 'VND-100001', name: 'PawStyle Studio', email: 'vendor@pawstyle.com',
    passwordHash: 'cf2c3f7a187bca4460c448d860783afe1b9a6bc2d5bd7bdb8c7b55ac069730bd',
    role: 'vendor', avatar: 'PS', storeName: 'PawStyle Wearables & Gear',
    businessType: 'Wearables & Clothes', gstin: '29ABCDE1234F1Z5', payoutUpi: 'pawstyle@upi',
    phone: '9888877771', city: 'Bangalore'
  },
  {
    id: 'vendor2', vendorId: 'VND-100002', name: "Meera's Kitchen", email: 'meera@kitchen.com',
    passwordHash: 'cf2c3f7a187bca4460c448d860783afe1b9a6bc2d5bd7bdb8c7b55ac069730bd',
    role: 'vendor', avatar: 'MK', storeName: "Meera's Pet Kitchen",
    businessType: 'Pet Food & Nutrition', gstin: '29XYZAB5678G2Z9', payoutUpi: 'meera@upi',
    phone: '9888877772', city: 'Bangalore'
  },
  {
    id: 'user1', name: 'Sandeep Kumar', email: 'sandeep@example.com',
    passwordHash: 'ad67b5eaa7a96aeb110661e555c3d58c65c4c435d9ac20afa22ae8c771656bd8',
    role: 'user', avatar: 'SK', phone: '9876543210', city: 'Bangalore'
  },
  {
    id: 'user2', name: 'Priya Sharma', email: 'priya@example.com',
    passwordHash: 'ad67b5eaa7a96aeb110661e555c3d58c65c4c435d9ac20afa22ae8c771656bd8',
    role: 'user', avatar: 'PS', phone: '9876543211', city: 'Mumbai'
  }
];
