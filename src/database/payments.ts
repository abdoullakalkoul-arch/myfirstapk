import { getDatabase } from './index';
import { Payment, StudentBalance } from '../types';

export const recordPayment = async (
  studentId: number,
  amount: number,
  date: string,
  note?: string
): Promise<number> => {
  const db = getDatabase();
  const result = await db.runAsync(
    'INSERT INTO payments (studentId, amount, date, note) VALUES (?, ?, ?, ?)',
    [studentId, amount, date, note || null]
  );
  return result.lastInsertRowId;
};

export const getStudentPayments = async (studentId: number): Promise<Payment[]> => {
  const db = getDatabase();
  const result = await db.getAllAsync<Payment>(
    'SELECT * FROM payments WHERE studentId = ? ORDER BY date DESC',
    [studentId]
  );
  return result;
};

export const getLastPaymentDate = async (studentId: number): Promise<string | null> => {
  const db = getDatabase();
  const result = await db.getFirstAsync<{ date: string }>(
    'SELECT date FROM payments WHERE studentId = ? ORDER BY date DESC LIMIT 1',
    [studentId]
  );
  return result?.date || null;
};

export const calculateStudentBalance = async (studentId: number): Promise<number> => {
  const db = getDatabase();
  
  const unpaidResult = await db.getFirstAsync<{ total: number | null }>(
    'SELECT SUM(price) as total FROM attendance WHERE studentId = ? AND paid = 0 AND status = "present"',
    [studentId]
  );
  
  const unpaidTotal = unpaidResult?.total || 0;
  
  const paymentsResult = await db.getFirstAsync<{ total: number | null }>(
    'SELECT SUM(amount) as total FROM payments WHERE studentId = ?',
    [studentId]
  );
  
  const paymentsTotal = paymentsResult?.total || 0;
  
  // إرجاع 0 إذا كان الناتج سالب
  return Math.max(0, unpaidTotal - paymentsTotal);
};

export const getAllStudentsBalances = async (): Promise<StudentBalance[]> => {
  const db = getDatabase();
  
  const query = `
    SELECT 
      s.id as studentId,
      s.name as studentName,
      COALESCE(SUM(CASE WHEN a.status = 'present' AND a.paid = 0 THEN a.price ELSE 0 END), 0) - COALESCE(p.totalPayments, 0) as balance,
      p.lastPaymentDate,
      p.lastPaymentAmount
    FROM students s
    LEFT JOIN attendance a ON s.id = a.studentId
    LEFT JOIN (
      SELECT 
        studentId, 
        SUM(amount) as totalPayments,
        MAX(date) as lastPaymentDate,
        (SELECT amount FROM payments p2 WHERE p2.studentId = payments.studentId ORDER BY date DESC LIMIT 1) as lastPaymentAmount
      FROM payments 
      GROUP BY studentId
    ) p ON s.id = p.studentId
    GROUP BY s.id, s.name, p.totalPayments, p.lastPaymentDate, p.lastPaymentAmount
    HAVING balance > 0
    ORDER BY s.name
  `;
  
  const result = await db.getAllAsync<StudentBalance>(query);
  return result;
};

export const zeroOutBalance = async (studentId: number): Promise<void> => {
  const db = getDatabase();
  
  // حذف سجل الحضور بالكامل
  await db.runAsync(
    'DELETE FROM attendance WHERE studentId = ?',
    [studentId]
  );
  
  // حذف سجل الدفعات بالكامل
  await db.runAsync(
    'DELETE FROM payments WHERE studentId = ?',
    [studentId]
  );
};

export const getStudentPaymentsHistory = async (studentId: number): Promise<Payment[]> => {
  const db = getDatabase();
  const result = await db.getAllAsync<Payment>(
    'SELECT * FROM payments WHERE studentId = ? ORDER BY date DESC',
    [studentId]
  );
  return result;
};

export const getLastPaymentWithAmount = async (studentId: number): Promise<{ date: string; amount: number } | null> => {
  const db = getDatabase();
  const result = await db.getFirstAsync<{ date: string; amount: number }>(
    'SELECT date, amount FROM payments WHERE studentId = ? ORDER BY date DESC LIMIT 1',
    [studentId]
  );
  return result || null;
};

export const deleteLastPayment = async (studentId: number): Promise<void> => {
  const db = getDatabase();
  await db.runAsync(
    'DELETE FROM payments WHERE id = (SELECT id FROM payments WHERE studentId = ? ORDER BY createdAt DESC LIMIT 1)',
    [studentId]
  );
};

export const recordPartialPayment = async (
  studentId: number,
  amount: number,
  date: string,
  note?: string
): Promise<void> => {
  const db = getDatabase();
  
  // حساب الرصيد الحالي قبل الدفع
  const currentBalance = await calculateStudentBalance(studentId);
  
  // إذا كان الرصيد صفر أو أقل، لا تسجل الدفعة
  if (currentBalance <= 0) {
    return;
  }
  
  // إذا كان المبلغ المدفوع أكبر من الرصيد، سجل فقط الرصيد المتبقي
  const actualPayment = Math.min(amount, currentBalance);
  
  // تسجيل الدفعة
  await db.runAsync(
    'INSERT INTO payments (studentId, amount, date, note) VALUES (?, ?, ?, ?)',
    [studentId, actualPayment, date, note || 'دفعة جزئية']
  );
  
  // حساب المتبقي بعد الدفع
  const balance = await calculateStudentBalance(studentId);
  
  // إذا كان الرصيد صفر أو أقل، حذف سجل الحضور والدفعات
  if (balance <= 0) {
    await db.runAsync(
      'DELETE FROM attendance WHERE studentId = ?',
      [studentId]
    );
    await db.runAsync(
      'DELETE FROM payments WHERE studentId = ?',
      [studentId]
    );
  }
};
