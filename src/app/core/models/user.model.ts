export interface User {
  id: string;
  login: string;
  email: string;
  role: string;
  createdAt: Date;
  profile?: UserProfile;
  userId?: string;
  completedTasksCount: number;
  rating: number;
  skills: string[];
}

export interface UserProfile {
  fullName: string;
  avatarUrl?: string;
  bio?: string;
  contactInfo?: string;
  rating: number;
  completedTasksCount: number;
}

export interface RegisterRequest {
  login: string;
  email: string;
  password: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface AuthResponse {
  token: string;
  login: string;
  email: string;
  role: string;
  userId?: string;
}
