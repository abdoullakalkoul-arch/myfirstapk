export interface Student {
  id: number;
  name: string;
  grade: string;
  price: number;
  phone: string | null;
  groupId: number | null;
  createdAt: string;
}

export interface Group {
  id: number;
  name: string;
  phone: string | null;
  createdAt: string;
}

export interface Attendance {
  id: number;
  studentId: number;
  date: string;
  status: 'present' | 'absent' | 'canceled';
  price: number;
  note?: string;
  paid: boolean;
  createdAt: string;
}

export interface Payment {
  id: number;
  studentId: number;
  amount: number;
  date: string;
  note?: string;
  createdAt: string;
}

export interface StudentBalance {
  studentId: number;
  studentName: string;
  balance: number;
  lastPaymentDate: string | null;
  lastPaymentAmount?: number;
}

export interface Country {
  code: string;
  name: string;
  dialCode: string;
  flag: string;
}

export interface PaymentHistory {
  id: number;
  studentId: number;
  amount: number;
  date: string;
  note?: string;
  createdAt: string;
}
