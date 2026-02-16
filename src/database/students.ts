import { getDatabase } from './index';
import { Student } from '../types';

export const createStudent = async (
  name: string,
  grade: string,
  price: number,
  phone: string | null,
  groupId: number | null
): Promise<number> => {
  const db = getDatabase();
  const result = await db.runAsync(
    'INSERT INTO students (name, grade, price, phone, groupId) VALUES (?, ?, ?, ?, ?)',
    [name, grade, price, phone, groupId]
  );
  return result.lastInsertRowId;
};

export const getAllStudents = async (): Promise<Student[]> => {
  const db = getDatabase();
  const result = await db.getAllAsync<Student>('SELECT * FROM students ORDER BY name');
  return result;
};

export const getStudentsByGroup = async (groupId: number): Promise<Student[]> => {
  const db = getDatabase();
  const result = await db.getAllAsync<Student>(
    'SELECT * FROM students WHERE groupId = ? ORDER BY name',
    [groupId]
  );
  return result;
};

export const getIndividualStudents = async (): Promise<Student[]> => {
  const db = getDatabase();
  const result = await db.getAllAsync<Student>(
    'SELECT * FROM students WHERE groupId IS NULL ORDER BY name'
  );
  return result;
};

export const updateStudent = async (
  id: number,
  name: string,
  grade: string,
  price: number,
  phone: string | null,
  groupId: number | null
): Promise<void> => {
  const db = getDatabase();
  await db.runAsync(
    'UPDATE students SET name = ?, grade = ?, price = ?, phone = ?, groupId = ? WHERE id = ?',
    [name, grade, price, phone, groupId, id]
  );
};

export const deleteStudent = async (id: number): Promise<void> => {
  const db = getDatabase();
  await db.runAsync('DELETE FROM attendance WHERE studentId = ?', [id]);
  await db.runAsync('DELETE FROM payments WHERE studentId = ?', [id]);
  await db.runAsync('DELETE FROM students WHERE id = ?', [id]);
};

export const getStudentById = async (id: number): Promise<Student | null> => {
  const db = getDatabase();
  const result = await db.getFirstAsync<Student>('SELECT * FROM students WHERE id = ?', [id]);
  return result || null;
};
