import { getDatabase } from './index';
import { Attendance } from '../types';

export const recordAttendance = async (
  studentId: number,
  date: string,
  status: 'present' | 'absent' | 'canceled',
  price: number,
  note?: string
): Promise<number> => {
  const db = getDatabase();
  
  const existing = await db.getFirstAsync<{ count: number }>(
    'SELECT COUNT(*) as count FROM attendance WHERE studentId = ? AND date = ?',
    [studentId, date]
  );
  
  if (existing && existing.count > 0) {
    throw new Error('تم تسجيل حضور لهذا الطالب/ـة في هذا اليوم مسبقاً');
  }
  
  const result = await db.runAsync(
    'INSERT INTO attendance (studentId, date, status, price, note) VALUES (?, ?, ?, ?, ?)',
    [studentId, date, status, price, note || null]
  );
  return result.lastInsertRowId;
};

export const getStudentAttendance = async (studentId: number, includeArchived: boolean = false): Promise<Attendance[]> => {
  const db = getDatabase();
  const query = includeArchived
    ? 'SELECT * FROM attendance WHERE studentId = ? ORDER BY date DESC'
    : 'SELECT * FROM attendance WHERE studentId = ? AND paid = 0 ORDER BY date DESC';
  
  const result = await db.getAllAsync<Attendance>(query, [studentId]);
  return result;
};

export const getUnpaidAttendance = async (studentId: number): Promise<Attendance[]> => {
  const db = getDatabase();
  const result = await db.getAllAsync<Attendance>(
    'SELECT * FROM attendance WHERE studentId = ? AND paid = 0 ORDER BY date',
    [studentId]
  );
  return result;
};

export const markAttendanceAsPaid = async (studentId: number): Promise<void> => {
  const db = getDatabase();
  await db.runAsync(
    'UPDATE attendance SET paid = 1 WHERE studentId = ? AND paid = 0',
    [studentId]
  );
};

export const updateAttendance = async (
  id: number,
  status: 'present' | 'absent' | 'canceled',
  price: number,
  note?: string
): Promise<void> => {
  const db = getDatabase();
  await db.runAsync(
    'UPDATE attendance SET status = ?, price = ?, note = ? WHERE id = ?',
    [status, price, note || null, id]
  );
};

export const deleteAttendance = async (id: number): Promise<void> => {
  const db = getDatabase();
  await db.runAsync('DELETE FROM attendance WHERE id = ?', [id]);
};

export const getAttendanceByDate = async (studentId: number, date: string): Promise<Attendance | null> => {
  const db = getDatabase();
  const result = await db.getFirstAsync<Attendance>(
    'SELECT * FROM attendance WHERE studentId = ? AND date = ?',
    [studentId, date]
  );
  return result || null;
};
