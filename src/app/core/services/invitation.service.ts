import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { ApiResponse } from '../models/topic.model';
import { AssignmentInvitation, AssignmentWithRounds, Assignment } from './assignment.service';
import { environment } from '../../../environments/environment';

export interface RespondToInvitationRequest {
  assignmentId: string;
  isApproved: boolean;
}

export interface SelectExecutorRequest {
  executorId: string;
}

@Injectable({
  providedIn: 'root'
})
export class InvitationService {
  private readonly http = inject(HttpClient);
  private readonly API_URL = environment.apiUrl;

  getAssignmentRecruitmentStatus(assignmentId: string): Observable<ApiResponse<AssignmentWithRounds>> {
    return this.http.get<ApiResponse<AssignmentWithRounds>>(`${this.API_URL}/AssignmentInvitations/assignment/${assignmentId}/recruitment`);
  }

  stopRecruitment(assignmentId: string): Observable<ApiResponse<any>> {
    return this.http.post<ApiResponse<any>>(`${this.API_URL}/AssignmentInvitations/assignment/${assignmentId}/stop`, {});
  }

  selectExecutor(assignmentId: string, request: SelectExecutorRequest): Observable<ApiResponse<AssignmentWithRounds>> {
    return this.http.post<ApiResponse<AssignmentWithRounds>>(`${this.API_URL}/AssignmentInvitations/assignment/${assignmentId}/select-executor`, request);
  }

  confirmExecutor(assignmentId: string): Observable<ApiResponse<AssignmentWithRounds>> {
    return this.http.post<ApiResponse<AssignmentWithRounds>>(`${this.API_URL}/AssignmentInvitations/assignment/${assignmentId}/confirm-executor`, {});
  }

  cancelSelection(assignmentId: string): Observable<ApiResponse<AssignmentWithRounds>> {
    return this.http.post<ApiResponse<AssignmentWithRounds>>(`${this.API_URL}/AssignmentInvitations/assignment/${assignmentId}/cancel-selection`, {});
  }
}
