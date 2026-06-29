import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { ApiResponse } from '../models/topic.model';
import { User } from './user.service';
import { environment } from '../../../environments/environment';

export interface StatisticsPermission {
  id: string;
  userId: string;
  userLogin: string;
  userEmail: string;
  canViewStatistics: boolean;
  grantedAt: Date;
  revokedAt?: Date;
  grantedByAdminLogin?: string;
  revokedByAdminLogin?: string;
  notes?: string;
}

export interface GrantStatisticsPermissionRequest {
  userId: string;
  notes?: string;
}

export interface RevokeStatisticsPermissionRequest {
  userId: string;
  notes?: string;
}

export interface MonthlyStatistics {
  month: string;
  assignmentsCreated: number;
  assignmentsCompleted: number;
  budgetSpent: number;
}

export interface TopSkill {
  skillName: string;
  usageCount: number;
}

export interface TopExecutor {
  executorId: string;
  executorLogin: string;
  completedTasksCount: number;
  totalEarned: number;
  rating: number;
}

export interface CustomerStatistics {
  totalAssignments: number;
  openAssignments: number;
  inProgressAssignments: number;
  completedAssignments: number;
  cancelledAssignments: number;
  totalBudgetSpent: number;
  averageBudgetPerAssignment: number;
  minBudget: number;
  maxBudget: number;
  uniqueExecutorsCount: number;
  averageExecutorRating: number;
  averageCompletionDays: number;
  completedOnTimeCount: number;
  completedLateCount: number;
  totalReviewsReceived: number;
  averageRatingReceived: number;
  totalReviewsGiven: number;
  monthlyStats: MonthlyStatistics[];
  topSkills: TopSkill[];
  topExecutors: TopExecutor[];
}

export interface StatisticsResponse {
  hasAccess: boolean;
  statistics?: CustomerStatistics;
  message?: string;
}

export interface BulkGrantRequest {
  userIds: string[];
  notes?: string;
}

export interface BulkRevokeRequest {
  userIds: string[];
  notes?: string;
}

export interface BulkGrantResult {
  granted: string[];
  restored: string[];
  alreadyGranted: string[];
  failed: { userId: string; error: string }[];
  totalSuccess: number;
}

export interface BulkRevokeResult {
  revoked: string[];
  alreadyRevoked: string[];
  failed: { userId: string; error: string }[];
  totalSuccess: number;
}

@Injectable({
  providedIn: 'root'
})
export class StatisticsPermissionService {
  private readonly http = inject(HttpClient);
  private readonly API_URL = environment.apiUrl;

  grantPermission(request: GrantStatisticsPermissionRequest): Observable<ApiResponse<StatisticsPermission>> {
    return this.http.post<ApiResponse<StatisticsPermission>>(`${this.API_URL}/admin/statistics/grant`, request);
  }

  revokePermission(request: RevokeStatisticsPermissionRequest): Observable<ApiResponse<StatisticsPermission>> {
    return this.http.post<ApiResponse<StatisticsPermission>>(`${this.API_URL}/admin/statistics/revoke`, request);
  }

  getMyStatistics(): Observable<ApiResponse<StatisticsResponse>> {
    return this.http.get<ApiResponse<StatisticsResponse>>(`${this.API_URL}/statistics/me`);
  }

  getCustomersWithoutAccess(): Observable<ApiResponse<User[]>> {
    return this.http.get<ApiResponse<User[]>>(`${this.API_URL}/admin/statistics/customers/without-access`);
  }

  getCustomersWithAccess(): Observable<ApiResponse<User[]>> {
    return this.http.get<ApiResponse<User[]>>(`${this.API_URL}/admin/statistics/customers/with-access`);
  }

  bulkGrantPermission(request: BulkGrantRequest): Observable<ApiResponse<BulkGrantResult>> {
    return this.http.post<ApiResponse<BulkGrantResult>>(`${this.API_URL}/admin/statistics/bulk-grant`, request);
  }

  bulkRevokePermission(request: BulkRevokeRequest): Observable<ApiResponse<BulkRevokeResult>> {
    return this.http.post<ApiResponse<BulkRevokeResult>>(`${this.API_URL}/admin/statistics/bulk-revoke`, request);
  }
}
