export interface ApiResponse<T = unknown> {
    success: boolean;
    message?: string;
    error?: string;
    data?: T;
  }
  
  export interface CaptchaChallenge {
    sessionToken: string;
    imageUrl: string;
    category: string;
  }
  
  export interface CaptchaVerification {
    success: boolean;
    message: string;
  }
  
  export interface LoginResponse {
    success: boolean;
    message?: string;
    error?: string;
    token?: string;
  }
  
  export interface RegisterResponse {
    success: boolean;
    message?: string;
    error?: string;
  }