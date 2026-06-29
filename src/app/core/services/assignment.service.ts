import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { ApiResponse } from '../models/topic.model';
import { environment } from '../../../environments/environment';

export interface Assignment {
  id: string;
  customerId: string;
  customerLogin: string;
  customerEmail: string;
  executorId?: string;
  executorLogin?: string;
  title: string;
  description: string;
  budget: number;
  deadline: Date;
  status: 'Open' | 'InProgress' | 'Completed' | 'Cancelled' | 'Dispute';
  createdAt: Date;
  completedAt?: Date;
  requiredSkills: string[];
  hashtagIds: number[];
  hashtagNames: string[];
  responsesCount: number;
  hasActiveResponse: boolean;
}

export interface CreateAssignmentRequest {
  title: string;
  description: string;
  budget: number;
  deadline: Date;
  skillIds: number[];
  hashtagIds: number[];
  requiredVerifiedSkillIds: number[];
  requiredCertificateIds: string[];
}

export interface UpdateAssignmentRequest {
  title: string;
  description: string;
  budget: number;
  deadline: Date;
  skillIds: number[];
  hashtagIds: number[];
}

export interface AssignmentFilterRequest {
  customerId?: string;
  executorId?: string;
  status?: string;
  minBudget?: number;
  maxBudget?: number;
  deadlineFrom?: Date;
  deadlineTo?: Date;
  hashtagIds?: number[];
  skillIds?: number[];
  searchTerm?: string;
  page: number;
  pageSize: number;
  sortBy: string;
  sortDescending: boolean;
  requiredVerifiedSkillIds: number[];
  requiredCertificateIds: number[];
  requiredVerifiedSkillNames?: string[];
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

export interface AssignmentResponse {
  id: string;
  assignmentId: string;
  userId: string;
  userLogin: string;
  message: string;
  status: 'Pending' | 'Accepted' | 'Rejected';
  createdAt: Date;
}

export interface CreateResponseRequest {
  assignmentId: string;
  message: string;
}

export interface AssignmentInvitation {
  id: string;
  assignmentId: string;
  executorId: string;
  executorLogin: string;
  response: 'Pending' | 'Approved' | 'Rejected' | 'Expired';
  invitedAt: Date;
  respondedAt?: Date;
  roundNumber: number;
}

export interface AssignmentRound {
  id: string;
  roundNumber: number;
  startedAt: Date;
  completedAt?: Date;
  status: 'Active' | 'Completed' | 'StoppedByCustomer' | 'Expired';
  targetCandidatesCount: number;
  approvedCount: number;
  pendingCount: number;
  rejectedCount: number;
  invitations: AssignmentInvitation[];
}

export interface AssignmentWithRounds extends Assignment {
  rounds: AssignmentRound[];
  canSelectExecutor: boolean;
  availableExecutors: AvailableExecutor[];
  selectionDeadline?: Date;
  isStopRequested: boolean;
  selectedExecutorId?: string;
}

export interface AvailableExecutor {
  id: string;
  login: string;
  rating: number;
  completedTasksCount: number;
  skills: string[];
}

@Injectable({
  providedIn: 'root'
})
export class AssignmentService {
  private readonly http = inject(HttpClient);
  private readonly API_URL = environment.apiUrl;

  getAssignments(filter: AssignmentFilterRequest): Observable<ApiResponse<PaginatedResult<Assignment>>> {
    const params = new URLSearchParams();
    if (filter.customerId) params.append('customerId', filter.customerId);
    if (filter.executorId) params.append('executorId', filter.executorId);
    if (filter.status) params.append('status', filter.status);
    if (filter.minBudget) params.append('minBudget', filter.minBudget.toString());
    if (filter.maxBudget) params.append('maxBudget', filter.maxBudget.toString());
    if (filter.deadlineFrom) params.append('deadlineFrom', filter.deadlineFrom.toISOString());
    if (filter.deadlineTo) params.append('deadlineTo', filter.deadlineTo.toISOString());
    if (filter.hashtagIds) params.append('hashtagIds', filter.hashtagIds.join(','));
    if (filter.skillIds) params.append('skillIds', filter.skillIds.join(','));
    if (filter.searchTerm) params.append('searchTerm', filter.searchTerm);
    params.append('page', filter.page.toString());
    params.append('pageSize', filter.pageSize.toString());
    params.append('sortBy', filter.sortBy);
    params.append('sortDescending', filter.sortDescending.toString());

    return this.http.get<ApiResponse<PaginatedResult<Assignment>>>(`${this.API_URL}/Assignments?${params.toString()}`);
  }

  getAssignmentById(id: string): Observable<ApiResponse<Assignment>> {
    return this.http.get<ApiResponse<Assignment>>(`${this.API_URL}/Assignments/${id}`);
  }

  createAssignment(request: CreateAssignmentRequest): Observable<ApiResponse<Assignment>> {
    return this.http.post<ApiResponse<Assignment>>(`${this.API_URL}/Assignments`, request);
  }

  updateAssignment(id: string, request: UpdateAssignmentRequest): Observable<ApiResponse<Assignment>> {
    return this.http.put<ApiResponse<Assignment>>(`${this.API_URL}/Assignments/${id}`, request);
  }

  deleteAssignment(id: string): Observable<ApiResponse<any>> {
    return this.http.delete<ApiResponse<any>>(`${this.API_URL}/Assignments/${id}`);
  }

  completeAssignment(id: string): Observable<ApiResponse<Assignment>> {
    return this.http.post<ApiResponse<Assignment>>(`${this.API_URL}/Assignments/${id}/complete`, {});
  }

  cancelAssignment(id: string): Observable<ApiResponse<Assignment>> {
    return this.http.post<ApiResponse<Assignment>>(`${this.API_URL}/Assignments/${id}/cancel`, {});
  }

  getMyCreatedAssignments(status?: string, page = 1, pageSize = 20): Observable<ApiResponse<PaginatedResult<Assignment>>> {
    let url = `${this.API_URL}/Assignments/me/created?page=${page}&pageSize=${pageSize}`;
    if (status) url += `&status=${status}`;
    return this.http.get<ApiResponse<PaginatedResult<Assignment>>>(url);
  }

  getMyExecutingAssignments(status?: string, page = 1, pageSize = 20): Observable<ApiResponse<PaginatedResult<Assignment>>> {
    let url = `${this.API_URL}/Assignments/me/executing?page=${page}&pageSize=${pageSize}`;
    if (status) url += `&status=${status}`;
    return this.http.get<ApiResponse<PaginatedResult<Assignment>>>(url);
  }

  createResponse(request: CreateResponseRequest): Observable<ApiResponse<AssignmentResponse>> {
    return this.http.post<ApiResponse<AssignmentResponse>>(`${this.API_URL}/Assignments/responses`, request);
  }

  getResponsesForAssignment(assignmentId: string): Observable<ApiResponse<AssignmentResponse[]>> {
    return this.http.get<ApiResponse<AssignmentResponse[]>>(`${this.API_URL}/Assignments/${assignmentId}/responses`);
  }

  notifyExecutors(assignmentId: string): Observable<ApiResponse<any>> {
    return this.http.post<ApiResponse<any>>(`${this.API_URL}/Assignments/${assignmentId}/notify`, {});
  }
}
