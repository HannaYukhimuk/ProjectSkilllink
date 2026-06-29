import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { ApiResponse } from '../models/topic.model';
import { environment } from '../../../environments/environment';

export interface Skill {
  id: number;
  name: string;
  category: string;
  description?: string;
  icon?: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt?: Date;
  usersCount: number;
  assignmentsCount: number;
}

export interface CreateSkillRequest {
  name: string;
  category: string;
  description?: string;
  icon?: string;
}

export interface UpdateSkillRequest {
  name: string;
  category: string;
  description?: string;
  icon?: string;
  isActive?: boolean;
}

export interface SkillFilterRequest {
  searchTerm?: string;
  category?: string;
  isActive?: boolean;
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
  hasPreviousPage: boolean;
  hasNextPage: boolean;
}
export interface UserSkill {
  userId: string;
  userLogin: string;
  skillId: number;
  skillName: string;
  skillCategory: string;
  proficiencyLevel: number;
  isVerified: boolean;
}

export interface AddUserSkillRequest {
  skillId: number;
  proficiencyLevel: number;
}

export interface UpdateUserSkillRequest {
  proficiencyLevel: number;
}
@Injectable({
  providedIn: 'root'
})
export class SkillService {
  private readonly http = inject(HttpClient);
  private readonly API_URL = environment.apiUrl;

  getSkills(filter: SkillFilterRequest): Observable<ApiResponse<PaginatedResult<Skill>>> {
    const params = new URLSearchParams();
    if (filter.searchTerm) params.append('searchTerm', filter.searchTerm);
    if (filter.category) params.append('category', filter.category);
    if (filter.isActive !== undefined) params.append('isActive', filter.isActive.toString());
    params.append('page', filter.page.toString());
    params.append('pageSize', filter.pageSize.toString());
    params.append('sortBy', filter.sortBy);
    params.append('sortDescending', filter.sortDescending.toString());

    return this.http.get<ApiResponse<PaginatedResult<Skill>>>(`${this.API_URL}/Skills?${params.toString()}`);
  }

  getAllCategories(): Observable<ApiResponse<string[]>> {
    return this.http.get<ApiResponse<string[]>>(`${this.API_URL}/Skills/categories`);
  }

  createSkill(request: CreateSkillRequest): Observable<ApiResponse<Skill>> {
    return this.http.post<ApiResponse<Skill>>(`${this.API_URL}/Skills`, request);
  }

  updateSkill(id: number, request: UpdateSkillRequest): Observable<ApiResponse<Skill>> {
    return this.http.put<ApiResponse<Skill>>(`${this.API_URL}/Skills/${id}`, request);
  }

  deleteSkill(id: number): Observable<ApiResponse<any>> {
    return this.http.delete<ApiResponse<any>>(`${this.API_URL}/Skills/${id}`);
  }

  getPopularSkills(topN: number = 10): Observable<ApiResponse<Skill[]>> {
    return this.http.get<ApiResponse<Skill[]>>(`${this.API_URL}/Skills/popular?topN=${topN}`);
  }

  getMySkills(): Observable<ApiResponse<UserSkill[]>> {
    return this.http.get<ApiResponse<UserSkill[]>>(`${this.API_URL}/Skills/me`);
  }

  addSkillToMe(request: AddUserSkillRequest): Observable<ApiResponse<UserSkill>> {
    return this.http.post<ApiResponse<UserSkill>>(`${this.API_URL}/Skills/me`, request);
  }

  updateMySkill(skillId: number, request: UpdateUserSkillRequest): Observable<ApiResponse<UserSkill>> {
    return this.http.put<ApiResponse<UserSkill>>(`${this.API_URL}/Skills/me/${skillId}`, request);
  }

  removeMySkill(skillId: number): Observable<ApiResponse<any>> {
    return this.http.delete<ApiResponse<any>>(`${this.API_URL}/Skills/me/${skillId}`);
  }

}
