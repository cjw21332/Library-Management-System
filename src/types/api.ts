export interface ApiResponse<T = unknown> {
  success: boolean;
  message?: string;
  error?: string;
  data?: T;
}

export interface User {
  id: number;
  student_id: string;
  first_name: string;
  middle_name: string | null;
  last_name: string;
  email: string;
  course: string | null;
  year_level: number | null;
  contact_number: string | null;
  role: 'student' | 'admin';
  created_at: string;
}

export interface Book {
  id: number;
  isbn: string;
  title: string;
  author: string;
  category: string;
  published_year: number | null;
  description: string | null;
  cover_url: string | null;
  total_copies: number;
  available_copies: number;
  times_borrowed: number;
  borrowed_by_me: number;
}

export interface Loan {
  id: number;
  book_id: number;
  title: string;
  author: string;
  cover_url: string | null;
  category: string;
  borrowed_at: string;
  due_date: string;
  returned_at: string | null;
  renewals: number;
  status: 'active' | 'returned';
  overdue: number;
}

export interface Booking {
  room_id: number;
  start_time: string;
  end_time: string;
  mine: number;
}

export interface Room {
  id: number;
  name: string;
  capacity: number;
  features: string[];
  status: 'available' | 'maintenance';
  bookings: Booking[];
}

export interface Reservation {
  id: number;
  room_name: string;
  start_time: string;
  end_time: string;
  purpose: string;
}

export interface PopularBook {
  id: number;
  title: string;
  author: string;
  cover_url: string | null;
  category: string;
  times_borrowed: number;
  available_copies: number;
}

export interface DashboardData {
  user: User;
  stats: {
    active_loans: number;
    overdue: number;
    due_soon: number;
    total_borrowed: number;
    max_loans: number;
    upcoming_reservations: number;
  };
  active_loans: Loan[];
  next_reservation: Reservation | null;
  popular: PopularBook[];
}
