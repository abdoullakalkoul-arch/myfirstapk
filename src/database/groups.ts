import { getDatabase } from './index';
import { Group } from '../types';

export const createGroup = async (name: string, phone: string | null = null): Promise<number> => {
  const db = getDatabase();
  const result = await db.runAsync('INSERT INTO groups (name, phone) VALUES (?, ?)', [name, phone]);
  return result.lastInsertRowId;
};

export const getAllGroups = async (): Promise<Group[]> => {
  const db = getDatabase();
  const result = await db.getAllAsync<Group>('SELECT * FROM groups ORDER BY name');
  return result;
};

export const updateGroup = async (id: number, name: string, phone: string | null = null): Promise<void> => {
  const db = getDatabase();
  await db.runAsync('UPDATE groups SET name = ?, phone = ? WHERE id = ?', [name, phone, id]);
};

export const deleteGroup = async (id: number): Promise<void> => {
  const db = getDatabase();
  await db.runAsync('UPDATE students SET groupId = NULL WHERE groupId = ?', [id]);
  await db.runAsync('DELETE FROM groups WHERE id = ?', [id]);
};

export const getGroupById = async (id: number): Promise<Group | null> => {
  const db = getDatabase();
  const result = await db.getFirstAsync<Group>('SELECT * FROM groups WHERE id = ?', [id]);
  return result || null;
};
