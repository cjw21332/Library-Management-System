import axios from 'axios';
import { SESSION_EXPIRED } from './api';
import type { ApiResponse } from '../types/api';

const http = axios.create({ baseURL: '/api/admin', withCredentials: true, timeout: 15000 });
http.interceptors.response.use(undefined, (error) => {
  if (error.response?.status === 401) window.dispatchEvent(new Event(SESSION_EXPIRED));
  return Promise.reject(error);
});
async function call<T>(method: 'get' | 'post' | 'put' | 'delete', url: string, data?: unknown) {
  return (await http.request<ApiResponse<T>>({ method, url, data })).data;
}

export interface Kpis {
  active_loans: number; overdue: number; due_today: number; on_shelf: number; total_copies: number; titles: number;
  students: number; new_students: number; rooms_today: number; pending_resets: number; loans_week: number;
}
export interface AttentionLoan { id: number; due_date: string; borrowed_at: string; overdue: number; title: string; author: string; student_id: string; student: string }
export interface Overview {
  kpis: Kpis;
  trend: { date: string; loans: number }[];
  attention: AttentionLoan[];
  categories: { category: string; total: number; available: number }[];
  activity: { type: 'borrowed' | 'returned' | 'reserved' | 'joined'; at: string; subject: string; actor: string }[];
  rooms_today: { id: number; start_time: string; end_time: string; purpose: string; room: string; student: string }[];
}
export interface AdminBook {
  id: number; isbn: string; title: string; author: string; category: string; published_year: number | null; description: string | null;
  cover_url: string | null; total_copies: number; available_copies: number; borrowed_copies: number; times_borrowed: number;
}
export interface AdminLoan {
  id: number; borrowed_at: string; due_date: string; returned_at: string | null; renewals: number; status: 'active' | 'returned'; overdue: number;
  title: string; author: string; cover_url: string | null; student_id: string; student: string; email: string;
}
export interface AdminReservation { id: number; start_time: string; end_time: string; purpose: string; status: 'approved' | 'cancelled'; created_at: string; room: string; capacity: number; student_id: string; student: string }
export interface AdminStudent {
  id: number; student_id: string; first_name: string; middle_name: string | null; last_name: string; email: string; course: string | null;
  year_level: number | null; contact_number: string | null; created_at: string; locked: number; active_loans: number; overdue: number; total_loans: number;
}
export interface ResetRequest { id: number; reference: string; status: 'pending' | 'completed' | 'expired'; created_at: string; student_id: string; email: string; student: string }
export type BookInput = { isbn: string; title: string; author: string; category: string; published_year: number | null; description: string | null; cover_url: string | null; copies: number };

const q = (params: Record<string, string>) => new URLSearchParams(Object.entries(params).filter(([, v]) => v)).toString();

export const admin = {
  overview: () => call<Overview>('get', '/overview.php'),
  books: () => call<AdminBook[]>('get', '/books.php'),
  createBook: (b: BookInput) => call<{ id: number }>('post', '/books.php', b),
  updateBook: (id: number, b: BookInput) => call<{ id: number }>('put', `/books.php?id=${id}`, b),
  deleteBook: (id: number) => call('delete', `/books.php?id=${id}`),
  loans: (status: string, search = '') => call<AdminLoan[]>('get', `/loans.php?${q({ status, q: search })}`),
  checkIn: (id: number) => call('post', '/loans.php', { borrowing_id: id }),
  reservations: (scope: 'upcoming' | 'past') => call<AdminReservation[]>('get', `/reservations.php?scope=${scope}`),
  cancelReservation: (id: number) => call('delete', `/reservations.php?id=${id}`),
  students: (search = '') => call<AdminStudent[]>('get', `/students.php?${q({ q: search })}`),
  unlock: (id: number) => call('post', '/students.php', { user_id: id, action: 'unlock' }),
  resets: () => call<ResetRequest[]>('get', '/resets.php'),
  completeReset: (id: number) => call<{ temporary_password: string }>('post', '/resets.php', { request_id: id, action: 'complete' }),
  dismissReset: (id: number) => call('post', '/resets.php', { request_id: id, action: 'dismiss' }),
};
