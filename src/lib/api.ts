import axios from 'axios';
import type { ApiResponse, Book, DashboardData, Loan, Reservation, Room, User } from '../types/api';

// Same-origin: Vite proxies /api to the PHP server, so the session cookie just works.
const http = axios.create({ baseURL: '/api', withCredentials: true, timeout: 15000 });

// Fired when any request comes back 401 so the auth context can drop the user.
export const SESSION_EXPIRED = 'session-expired';
http.interceptors.response.use(undefined, (error) => {
  if (error.response?.status === 401 && !String(error.config?.url).includes('login.php')) {
    window.dispatchEvent(new Event(SESSION_EXPIRED));
  }
  return Promise.reject(error);
});

export function errorMessage(error: unknown, fallback = 'Something went wrong. Please try again.'): string {
  if (axios.isAxiosError(error)) {
    if (!error.response) return 'Cannot reach the library server. Check that it is running.';
    return (error.response.data as ApiResponse)?.error || fallback;
  }
  return error instanceof Error ? error.message : fallback;
}

async function call<T>(method: 'get' | 'post' | 'put' | 'delete', url: string, body?: unknown) {
  const { data } = await http.request<ApiResponse<T>>({ method, url, data: body });
  return data;
}

export interface PublicStats {
  titles: number; on_shelf: number; categories: number; rooms: number;
  loan_days: number; max_loans: number; max_renewals: number;
  hours: { open: number; close: number; days: string };
}

export const api = {
  stats: () => call<PublicStats>('get', '/stats.php'),
  requestReset: (studentId: string, email: string) => call<{ reference: string }>('post', '/reset_request.php', { studentId, email }),
  session: () => call<{ user: User | null }>('get', '/session.php'),
  login: (studentId: string, password: string) => call<{ user: User }>('post', '/login.php', { studentId, password }),
  register: (body: { studentId: string; email: string; password: string; firstName: string; middleName?: string; lastName: string }) =>
    call<{ user: User }>('post', '/register.php', body),
  logout: () => call('post', '/logout.php'),

  dashboard: () => call<DashboardData>('get', '/dashboard.php'),
  books: (params: { search?: string; category?: string; available?: boolean; sort?: string }) => {
    const q = new URLSearchParams();
    if (params.search) q.set('search', params.search);
    if (params.category) q.set('category', params.category);
    if (params.available) q.set('available', '1');
    if (params.sort) q.set('sort', params.sort);
    return call<{ books: Book[]; categories: string[] }>('get', `/books.php?${q}`);
  },
  borrow: (bookId: number) => call<Loan>('post', '/borrow.php', { book_id: bookId }),
  renew: (loanId: number) => call<Loan>('post', '/renew.php', { borrowing_id: loanId }),
  returnBook: (loanId: number) => call('post', '/return.php', { borrowing_id: loanId }),
  loans: (status: 'all' | 'active' | 'returned' | 'overdue' = 'all') => call<Loan[]>('get', `/loans.php?status=${status}`),

  rooms: (date: string) =>
    call<{ rooms: Room[]; my_reservations: Reservation[]; hours: { open: number; close: number } }>('get', `/rooms.php?date=${date}`),
  reserve: (body: { room_id: number; start_time: string; end_time: string; purpose: string }) => call('post', '/rooms.php', body),
  cancelReservation: (id: number) => call('delete', `/rooms.php?id=${id}`),

  profile: () => call<{ user: User; stats: { total_borrowed: number; active_loans: number; returned: number } }>('get', '/profile.php'),
  updateProfile: (body: Partial<User>) => call<{ user: User }>('put', '/profile.php', body),
  changePassword: (current_password: string, new_password: string) =>
    call('post', '/password.php', { current_password, new_password }),
};
