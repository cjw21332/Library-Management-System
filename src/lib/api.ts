import axios, { AxiosError } from 'axios';
import type { ApiResponse, LoginResponse, RegisterResponse } from '../types/api';

const API_URL = 'http://localhost/qcu_library/my-project/api';

// Create axios instance with default config
const api = axios.create({
  baseURL: API_URL,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 10000, // 10 second timeout
});

// Add response interceptor for error handling
api.interceptors.response.use(
  response => response,
  (error: AxiosError) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('isAuthenticated');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export const signUp = async (
  studentId: string,
  email: string,
  password: string,
  firstName: string,
  middleName: string | undefined,
  lastName: string,
  captchaToken: string
): Promise<ApiResponse<RegisterResponse>> => {
  try {
    const { data } = await api.post<ApiResponse<RegisterResponse>>('/register.php', {
      studentId,
      email,
      password,
      firstName,
      middleName,
      lastName,
      captchaToken,
    });
    return data;
  } catch (error) {
    if (axios.isAxiosError(error)) {
      throw new Error(error.response?.data?.error || 'Registration failed');
    }
    throw error;
  }
};

export const signIn = async (
  studentId: string,
  password: string,
  captchaToken: string
): Promise<ApiResponse<LoginResponse>> => {
  try {
    const { data } = await api.post<ApiResponse<LoginResponse>>('/login.php', {
      studentId,
      password,
      captchaToken,
    });

    if (data.success) {
      localStorage.setItem('isAuthenticated', 'true');
    }
    return data;
  } catch (error) {
    if (axios.isAxiosError(error)) {
      throw new Error(error.response?.data?.error || 'Login failed');
    }
    throw error;
  }
};

export const checkSession = async (): Promise<ApiResponse> => {
  try {
    const { data } = await api.get<ApiResponse>('/check_session.php');
    return data;
  } catch (error) {
    if (axios.isAxiosError(error)) {
      throw new Error(error.response?.data?.error || 'Session check failed');
    }
    throw error;
  }
};

export const logout = async (): Promise<ApiResponse> => {
  try {
    const { data } = await api.post<ApiResponse>('/logout.php');
    if (data.success) {
      localStorage.removeItem('isAuthenticated');
    }
    return data;
  } catch (error) {
    if (axios.isAxiosError(error)) {
      throw new Error(error.response?.data?.error || 'Logout failed');
    }
    throw error;
  }
};
