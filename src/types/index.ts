export interface User {
    firstName: string;
    middleName?: string;
    lastName: string;
    studentNo: string;
    email: string;
    password: string;
  }
  
  export interface LoginFormData {
    email: string;
    password: string;
  }