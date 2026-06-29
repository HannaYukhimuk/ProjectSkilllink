import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { ApiResponse } from '../models/topic.model';
import { environment } from '../../../environments/environment';

export interface User {
  id: string;
  login: string;
  email: string;
  role: string;
  createdAt: string;
  lastLoginAt?: string;
  isActive: boolean;
  _isProcessing?: boolean;
  profile?: {
    fullName: string;
    rating: number;
    completedTasksCount: number;
  };
  skills: string[];
}

export interface UserFilterRequest {
  searchTerm?: string;
  role?: string;
  isActive?: boolean;
  minCompletedTasks?: number;
  minRating?: number;
  skillIds?: number[];
  page: number;
  pageSize: number;
  sortBy: string;
  sortDescending: boolean;
}

export interface PaginatedResult<T> {
  items: T[];
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface UserStatistics {
  total: number;
  active: number;
  blocked: number;
  admins: number;
  workers: number;
  regular: number;
}

@Injectable({
  providedIn: 'root'
})
export class UserService {
  private readonly http = inject(HttpClient);
  private readonly API_URL = environment.apiUrl;

  getUsers(filter: UserFilterRequest): Observable<ApiResponse<PaginatedResult<User>>> {
    const params = new URLSearchParams();
    if (filter.searchTerm) params.append('searchTerm', filter.searchTerm);
    if (filter.role) params.append('role', filter.role);
    if (filter.isActive !== undefined) params.append('isActive', filter.isActive.toString());
    if (filter.minCompletedTasks) params.append('minCompletedTasks', filter.minCompletedTasks.toString());
    if (filter.minRating) params.append('minRating', filter.minRating.toString());
    params.append('page', filter.page.toString());
    params.append('pageSize', filter.pageSize.toString());
    params.append('sortBy', filter.sortBy);
    params.append('sortDescending', filter.sortDescending.toString());

    return this.http.get<ApiResponse<PaginatedResult<User>>>(`${this.API_URL}/Users?${params.toString()}`);
  }

  createUser(user: any): Observable<ApiResponse<User>> {
    return this.http.post<ApiResponse<User>>(`${this.API_URL}/Users`, user);
  }

  updateUser(id: string, user: any): Observable<ApiResponse<User>> {
    return this.http.put<ApiResponse<User>>(`${this.API_URL}/Users/${id}`, user);
  }

  deleteUser(id: string): Observable<ApiResponse<any>> {
    return this.http.delete<ApiResponse<any>>(`${this.API_URL}/Users/${id}`);
  }

  blockUser(id: string, reason?: string): Observable<ApiResponse<User>> {
    return this.http.post<ApiResponse<User>>(`${this.API_URL}/Users/${id}/block`, { reason });
  }

  unblockUser(id: string): Observable<ApiResponse<User>> {
    return this.http.post<ApiResponse<User>>(`${this.API_URL}/Users/${id}/unblock`, {});
  }

  getStatistics(): Observable<ApiResponse<UserStatistics>> {
    return this.http.get<ApiResponse<UserStatistics>>(`${this.API_URL}/Users/statistics`);
  }
}
