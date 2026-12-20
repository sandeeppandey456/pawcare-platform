// ==========================================
// PAWCARE - Database schema (single source of truth)
// ==========================================
// Used by api/setup.js and scripts/init-turso.js so the two can never drift.

export const SCHEMA_STATEMENTS = [
  `CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    name TEXT,
    email TEXT UNIQUE,
    password_hash TEXT,
    phone TEXT,
    city TEXT,
    avatar TEXT,
    role TEXT DEFAULT 'user',
    storeName TEXT,
    businessType TEXT,
    gstin TEXT,
    payoutUpi TEXT,
    vendorId TEXT,
    storeDescription TEXT,
    customItems TEXT,
    isBlocked INTEGER DEFAULT 0,
    status TEXT DEFAULT 'active',
    blockedReason TEXT,
    createdAt TEXT,
    updatedAt TEXT
  )`,
  `CREATE TABLE IF NOT EXISTS sessions (
    token TEXT PRIMARY KEY,
    userId TEXT NOT NULL,
    role TEXT NOT NULL,
    createdAt TEXT NOT NULL,
    expiresAt TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS doctors (
    id TEXT PRIMARY KEY,
    name TEXT, specialty TEXT, hospital TEXT, city TEXT,
    rating REAL, reviews INTEGER, experience TEXT,
    available24x7 INTEGER, videoCall INTEGER,
    phone TEXT, fee REAL, image TEXT, tags TEXT,
    address TEXT, googlePlaceId TEXT, lat REAL, lng REAL,
    updatedAt TEXT
  )`,
  `CREATE TABLE IF NOT EXISTS hospitals (
    id TEXT PRIMARY KEY,
    name TEXT, city TEXT, area TEXT, rating REAL, reviews INTEGER,
    phone TEXT, emergency INTEGER, image TEXT, features TEXT,
    priceRange TEXT, address TEXT, googleRating REAL,
    googleReviewsCount INTEGER, lat REAL, lng REAL, updatedAt TEXT
  )`,
  `CREATE TABLE IF NOT EXISTS products (
    id TEXT PRIMARY KEY,
    name TEXT, category TEXT, subcategory TEXT,
    price REAL, originalPrice REAL, image TEXT,
    rating REAL, reviews INTEGER, seller TEXT,
    vendorId TEXT, vendorCode TEXT, sellerType TEXT,
    description TEXT, inStock INTEGER, stockCount INTEGER DEFAULT 50,
    tag TEXT, updatedAt TEXT
  )`,
  `CREATE TABLE IF NOT EXISTS blocked_list (
    id TEXT PRIMARY KEY,
    type TEXT, value TEXT UNIQUE, reason TEXT,
    blockedBy TEXT, createdAt TEXT, updatedAt TEXT
  )`,
  `CREATE TABLE IF NOT EXISTS reviews (
    id TEXT PRIMARY KEY,
    entityId TEXT, entityType TEXT, authorName TEXT, authorAvatar TEXT,
    reviewerLevel TEXT, rating REAL, date TEXT, text TEXT,
    likes INTEGER DEFAULT 0, userId TEXT, updatedAt TEXT
  )`,
  `CREATE TABLE IF NOT EXISTS adoption (
    id TEXT PRIMARY KEY,
    name TEXT, type TEXT, breed TEXT, age TEXT, gender TEXT, size TEXT,
    vaccinated INTEGER, neutered INTEGER, description TEXT, city TEXT,
    contactName TEXT, contactPhone TEXT, image TEXT,
    status TEXT, fee REAL, listedBy TEXT, userId TEXT, updatedAt TEXT
  )`,
  `CREATE TABLE IF NOT EXISTS boarding (
    id TEXT PRIMARY KEY,
    name TEXT, type TEXT, city TEXT, area TEXT,
    rating REAL, reviews INTEGER, pricePerDay REAL, image TEXT,
    features TEXT, description TEXT, ownerType TEXT, address TEXT,
    googleRating REAL, googleReviewsCount INTEGER, lat REAL, lng REAL,
    updatedAt TEXT
  )`,
  `CREATE TABLE IF NOT EXISTS places (
    id TEXT PRIMARY KEY,
    name TEXT, type TEXT, city TEXT, area TEXT,
    rating REAL, reviews INTEGER, image TEXT, features TEXT,
    description TEXT, priceRange TEXT, address TEXT,
    googleRating REAL, googleReviewsCount INTEGER, lat REAL, lng REAL,
    updatedAt TEXT
  )`,
  `CREATE TABLE IF NOT EXISTS food_suppliers (
    id TEXT PRIMARY KEY,
    name TEXT, type TEXT, city TEXT, rating REAL, reviews INTEGER,
    image TEXT, description TEXT, priceRange TEXT, delivery INTEGER,
    phone TEXT, address TEXT, googleRating REAL, googleReviewsCount INTEGER,
    updatedAt TEXT
  )`,
  `CREATE TABLE IF NOT EXISTS cremation (
    id TEXT PRIMARY KEY,
    name TEXT, city TEXT, rating REAL, reviews INTEGER, image TEXT,
    services TEXT, priceRange TEXT, phone TEXT, description TEXT,
    address TEXT, googleRating REAL, googleReviewsCount INTEGER, updatedAt TEXT
  )`,
  `CREATE TABLE IF NOT EXISTS vaccinations (
    id TEXT PRIMARY KEY,
    petName TEXT, petType TEXT, vaccineName TEXT, date TEXT,
    nextDue TEXT, doctor TEXT, hospital TEXT, status TEXT,
    userId TEXT, updatedAt TEXT
  )`,
  `CREATE TABLE IF NOT EXISTS vet_visits (
    id TEXT PRIMARY KEY,
    petName TEXT, petType TEXT, date TEXT, doctor TEXT, hospital TEXT,
    reason TEXT, diagnosis TEXT, prescription TEXT,
    weight TEXT, temperature TEXT, notes TEXT,
    userId TEXT, updatedAt TEXT
  )`,
  `CREATE TABLE IF NOT EXISTS bookings (
    id TEXT PRIMARY KEY,
    type TEXT, doctorId TEXT, doctorName TEXT, hospitalId TEXT, hospital TEXT,
    boardingId TEXT, boardingName TEXT, petName TEXT, date TEXT, time TEXT,
    checkIn TEXT, checkOut TEXT, reason TEXT, fee REAL, status TEXT,
    userId TEXT, createdAt TEXT, updatedAt TEXT
  )`,
  `CREATE TABLE IF NOT EXISTS orders (
    id TEXT PRIMARY KEY,
    userId TEXT, name TEXT, items TEXT,
    subtotal REAL, discount REAL, total REAL,
    address TEXT, city TEXT, pin TEXT, phone TEXT, payment TEXT,
    status TEXT, date TEXT, updatedAt TEXT
  )`,
  `CREATE TABLE IF NOT EXISTS lost_found (
    id TEXT PRIMARY KEY,
    type TEXT, status TEXT, petType TEXT, breed TEXT, name TEXT,
    location TEXT, city TEXT, date TEXT, reward TEXT,
    contactName TEXT, contactPhone TEXT, description TEXT, image TEXT,
    userId TEXT, updatedAt TEXT
  )`,
  `CREATE TABLE IF NOT EXISTS stray_reports (
    id TEXT PRIMARY KEY,
    animalType TEXT, condition TEXT, location TEXT, area TEXT, landmark TEXT,
    city TEXT, reporterName TEXT, reporterPhone TEXT, reportedBy TEXT,
    urgency TEXT, description TEXT, image TEXT, status TEXT, date TEXT,
    userId TEXT, updatedAt TEXT
  )`
];

// Columns that are stored as JSON strings in SQLite.
export const JSON_FIELDS = ['tags', 'features', 'services', 'items', 'customItems'];

// Columns that are stored as 0/1 integers in SQLite.
export const BOOL_FIELDS = [
  'available24x7', 'videoCall', 'emergency', 'inStock',
  'vaccinated', 'neutered', 'delivery', 'isBlocked'
];

// Tables anyone (including logged-out visitors) may read.
export const PUBLIC_TABLES = [
  'doctors', 'hospitals', 'products', 'adoption', 'boarding', 'places',
  'food_suppliers', 'cremation', 'lost_found', 'stray_reports', 'reviews'
];

// Tables whose rows belong to a single user.
export const USER_SCOPED_TABLES = ['vaccinations', 'vet_visits', 'bookings', 'orders'];

// Tables only an administrator may read or write.
export const ADMIN_ONLY_TABLES = ['users', 'blocked_list'];

export const ALL_TABLES = [
  'doctors', 'hospitals', 'products', 'adoption', 'boarding', 'places',
  'food_suppliers', 'cremation', 'vaccinations', 'vet_visits', 'bookings',
  'orders', 'lost_found', 'stray_reports', 'reviews', 'users', 'blocked_list'
];

function parseColumns(ddl) {
  const body = ddl.slice(ddl.indexOf('(') + 1, ddl.lastIndexOf(')'));
  return body
    .split('\n')
    .map((line) => line.trim().split(/\s+/)[0])
    .filter((name) => name && !name.startsWith('--'));
}

const EXPECTED_COLUMNS = Object.fromEntries(
  SCHEMA_STATEMENTS.map((ddl) => {
    const table = ddl.match(/CREATE TABLE IF NOT EXISTS\s+(\w+)/i)[1];
    return [table, parseColumns(ddl)];
  })
);

const initializedClients = new WeakSet();

/**
 * Create missing tables and add any columns introduced after a table was
 * first created. Safe to call on every cold start; the work is cached per
 * client instance.
 */
export async function ensureSchema(client) {
  if (initializedClients.has(client)) return;
  await client.batch(SCHEMA_STATEMENTS);

  for (const [table, columns] of Object.entries(EXPECTED_COLUMNS)) {
    const info = await client.execute(`PRAGMA table_info(${table})`);
    const existing = new Set(info.rows.map((r) => r.name));
    for (const col of columns) {
      if (!existing.has(col)) {
        // All columns added after v1 are TEXT or INTEGER; SQLite is dynamically
        // typed, so TEXT is a safe default for both.
        await client.execute(`ALTER TABLE ${table} ADD COLUMN ${col} TEXT`);
      }
    }
  }

  initializedClients.add(client);
}
