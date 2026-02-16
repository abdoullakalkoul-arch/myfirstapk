import * as SQLite from 'expo-sqlite';

let db: SQLite.SQLiteDatabase | null = null;

export const initDatabase = async (): Promise<SQLite.SQLiteDatabase> => {
  if (db) return db;

  db = await SQLite.openDatabaseAsync('accounting.db');

  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS groups (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      phone TEXT,
      createdAt TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS students (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      grade TEXT NOT NULL,
      price REAL NOT NULL,
      phone TEXT,
      groupId INTEGER,
      createdAt TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (groupId) REFERENCES groups(id)
    );

    CREATE TABLE IF NOT EXISTS attendance (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      studentId INTEGER NOT NULL,
      date TEXT NOT NULL,
      status TEXT NOT NULL CHECK(status IN ('present', 'absent', 'canceled')),
      price REAL NOT NULL,
      note TEXT,
      paid INTEGER DEFAULT 0,
      createdAt TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (studentId) REFERENCES students(id),
      UNIQUE(studentId, date)
    );

    CREATE TABLE IF NOT EXISTS payments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      studentId INTEGER NOT NULL,
      amount REAL NOT NULL,
      date TEXT NOT NULL,
      note TEXT,
      createdAt TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (studentId) REFERENCES students(id)
    );

    CREATE INDEX IF NOT EXISTS idx_attendance_student ON attendance(studentId);
    CREATE INDEX IF NOT EXISTS idx_attendance_date ON attendance(date);
    CREATE INDEX IF NOT EXISTS idx_attendance_paid ON attendance(paid);
    CREATE INDEX IF NOT EXISTS idx_payments_student ON payments(studentId);
  `);

  // Migration: إضافة عمود phone إلى جدول groups إذا لم يكن موجوداً
  try {
    const tableInfo = await db.getAllAsync('PRAGMA table_info(groups)');
    const hasPhoneColumn = tableInfo.some((col: any) => col.name === 'phone');
    
    if (!hasPhoneColumn) {
      await db.execAsync('ALTER TABLE groups ADD COLUMN phone TEXT;');
      console.log('✅ تم إضافة عمود phone إلى جدول groups');
    }
  } catch (error) {
    console.error('خطأ في migration:', error);
  }

  return db;
};

export const getDatabase = (): SQLite.SQLiteDatabase => {
  if (!db) {
    throw new Error('Database not initialized. Call initDatabase first.');
  }
  return db;
};
