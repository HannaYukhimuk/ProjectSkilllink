import { Injectable, inject, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Observable, BehaviorSubject, tap, map } from 'rxjs';
import { Router } from '@angular/router';
import { AuthResponse, LoginRequest, RegisterRequest, User } from '../models/user.model';
import { jwtDecode } from 'jwt-decode';
import { environment } from '../../../environments/environment';

interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly platformId = inject(PLATFORM_ID);

  private readonly API_URL = environment.apiUrl;
  private readonly TOKEN_KEY = 'access_token';
  private readonly USER_KEY = 'current_user';

  private currentUserSubject = new BehaviorSubject<User | null>(null);
  public currentUser$ = this.currentUserSubject.asObservable();

  private isAuthenticatedSubject = new BehaviorSubject<boolean>(false);
  public isAuthenticated$ = this.isAuthenticatedSubject.asObservable();

  private isBrowser: boolean;

  constructor() {
    this.isBrowser = isPlatformBrowser(this.platformId);
    if (this.isBrowser) {
      this.loadUserFromToken();
      this.isAuthenticatedSubject.next(this.hasToken());
      this.loadStoredUser();
    }
  }

  register(request: RegisterRequest): Observable<AuthResponse> {
    return this.http.post<ApiResponse<AuthResponse>>(`${this.API_URL}/Auth/register`, request)
      .pipe(
        map(response => {
          if (!response.success || !response.data) {
            throw new Error(response.error || 'Registration failed');
          }
          return response.data;
        }),
        tap(authResponse => {
          if (this.isBrowser) {
            this.handleAuthResponse(authResponse);
          }
        })
      );
  }

  login(request: LoginRequest): Observable<AuthResponse> {
    return this.http.post<ApiResponse<AuthResponse>>(`${this.API_URL}/Auth/login`, request)
      .pipe(
        map(response => {
          if (!response.success || !response.data) {
            throw new Error(response.error || 'Login failed');
          }
          return response.data;
        }),
        tap(authResponse => {
          if (this.isBrowser) {
            this.handleAuthResponse(authResponse);
          }
        })
      );
  }

  logout(): void {
    if (this.isBrowser) {
      localStorage.removeItem(this.TOKEN_KEY);
      localStorage.removeItem(this.USER_KEY);
    }
    this.currentUserSubject.next(null);
    this.isAuthenticatedSubject.next(false);
    this.router.navigate(['/login']);
  }

  getToken(): string | null {
    if (this.isBrowser) {
      return localStorage.getItem(this.TOKEN_KEY);
    }
    return null;
  }

  getCurrentUser(): User | null {
    return this.currentUserSubject.value;
  }

  isAdmin(): boolean {
    const user = this.getCurrentUser();
    return user?.role === 'Admin';
  }

  getUserIdFromToken(): string | null {
    const token = this.getToken();
    if (!token) return null;
    try {
      const decoded: any = jwtDecode(token);
      return decoded.sub || decoded['http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier'] || null;
    } catch (e) {
      console.error('Failed to decode token', e);
      return null;
    }
  }

  private handleAuthResponse(response: AuthResponse): void {
    localStorage.setItem(this.TOKEN_KEY, response.token);
    const user: User = {
      id: response.userId || 'unknown',
      login: response.login,
      email: response.email,
      role: response.role,
      createdAt: new Date(),
      completedTasksCount: 0,
      rating: 0,
      skills: []
    };
    localStorage.setItem(this.USER_KEY, JSON.stringify(user));
    this.currentUserSubject.next(user);
    this.isAuthenticatedSubject.next(true);
  }

  private loadStoredUser(): void {
    if (!this.isBrowser) return;

    const storedUser = localStorage.getItem(this.USER_KEY);
    if (storedUser && this.hasToken()) {
      this.currentUserSubject.next(JSON.parse(storedUser));
      this.isAuthenticatedSubject.next(true);
    }
  }

  private hasToken(): boolean {
    if (!this.isBrowser) return false;
    return !!localStorage.getItem(this.TOKEN_KEY);
  }

  loadUserFromToken(): void {
    const token = this.getToken();
    if (token && this.isBrowser) {
      try {
        const decoded: any = jwtDecode(token);
        const user: User = {
          id: decoded.sub || decoded['http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier'],
          login: decoded.unique_name || decoded['http://schemas.xmlsoap.org/ws/2005/05/identity/claims/name'],
          email: decoded.email || decoded['http://schemas.xmlsoap.org/ws/2005/05/identity/claims/emailaddress'],
          role: decoded.role || decoded['http://schemas.microsoft.com/ws/2008/06/identity/claims/role'],
          createdAt: new Date(),
          completedTasksCount: 0,
          rating: 0,
          skills: []
        };

        if (user.id && user.login) {
          this.currentUserSubject.next(user);
          this.isAuthenticatedSubject.next(true);
          if (this.isBrowser) {
            localStorage.setItem(this.USER_KEY, JSON.stringify(user));
          }
          console.log('User loaded from token:', user);
        }
      } catch (e) {
        console.error('Failed to decode token', e);
      }
    }
  }
}
