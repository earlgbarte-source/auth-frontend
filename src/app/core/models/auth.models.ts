export interface User {
  id: number;
  name: string;
  email: string;
  role: 'Admin' | 'User';
  verified: boolean;
  disabled?: boolean;
  createdAt: string;
}

export interface AuthResponse {
  token: string;
  user: User;
}