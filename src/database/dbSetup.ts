// dbSetup.js
import { SQLiteDatabase } from "expo-sqlite";

export const initDatabase = async (db: SQLiteDatabase) => {
  // Bật foreign keys
  await db.execAsync(`PRAGMA foreign_keys = ON;`);

  // // ─── PHẦN RESET DB (CHỈ DÙNG TRONG DEV, COMMENT LẠI SAU KHI ỔN) ───
  // await db.execAsync(`DROP TABLE IF EXISTS Order_Items;`);
  // await db.execAsync(`DROP TABLE IF EXISTS Orders;`);
  // await db.execAsync(`DROP TABLE IF EXISTS Products;`);
  // await db.execAsync(`DROP TABLE IF EXISTS Categories;`);

  // ─── MIGRATIONS ───
  try {
    await db.execAsync(`ALTER TABLE Products ADD COLUMN import_price REAL DEFAULT 0;`);
  } catch {
    // Column already exists or table does not exist yet
  }
  try {
    await db.execAsync(`ALTER TABLE Order_Items ADD COLUMN import_price_per_item REAL DEFAULT 0;`);
  } catch {
    // Column already exists or table does not exist yet
  }
  try {
    await db.execAsync(`ALTER TABLE Categories ADD COLUMN image_uri TEXT;`);
  } catch {
    // Column already exists or table does not exist yet
  }
  const additiveMigrations = [
    `ALTER TABLE Products ADD COLUMN price_s REAL;`,
    `ALTER TABLE Products ADD COLUMN price_m REAL;`,
    `ALTER TABLE Products ADD COLUMN price_l REAL;`,
    `ALTER TABLE Products ADD COLUMN low_stock_threshold INTEGER NOT NULL DEFAULT 5;`,
    `ALTER TABLE Orders ADD COLUMN customer_name TEXT;`,
    `ALTER TABLE Orders ADD COLUMN customer_phone TEXT;`,
  ];

  for (const statement of additiveMigrations) {
    try {
      await db.execAsync(statement);
    } catch {
      // Column already exists or table does not exist yet
    }
  }

  // Tạo lại bảng mới hoàn toàn
  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS Categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      image_uri TEXT
    );
  `);

  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS Products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      category_id INTEGER,
      image_uri TEXT,
      price REAL NOT NULL,
      price_s REAL,
      price_m REAL,
      price_l REAL,
      quantity INTEGER NOT NULL DEFAULT 0,
      import_price REAL NOT NULL DEFAULT 0,
      low_stock_threshold INTEGER NOT NULL DEFAULT 5,
      FOREIGN KEY (category_id) REFERENCES Categories (id) ON DELETE SET NULL
    );
  `);

  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS Orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      created_at TEXT NOT NULL,
      total_amount REAL NOT NULL,
      status TEXT DEFAULT 'completed',
      payment_method TEXT DEFAULT 'cash',
      customer_name TEXT,
      customer_phone TEXT
    );
  `);

  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS Order_Items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id INTEGER NOT NULL,
      product_id INTEGER,
      product_name_at_sale TEXT NOT NULL,
      quantity INTEGER NOT NULL,
      price_at_sale REAL NOT NULL,
      import_price_per_item REAL NOT NULL DEFAULT 0,
      FOREIGN KEY (order_id) REFERENCES Orders (id) ON DELETE CASCADE,
      FOREIGN KEY (product_id) REFERENCES Products (id) ON DELETE SET NULL
    );
  `);

  console.log("Database đã được khởi tạo thành công!");
};
