import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { ApiResponse } from '../models/topic.model';
import {
  Review,
  CreateReviewRequest,
  CreateUserReviewRequest,  // Добавить импорт
  UpdateReviewRequest,
  UserRating,
  PaginatedReviews,
  AppReviewsResponse,
  AdminReviewRequest,
  AssignmentReview, CreateAppReviewRequest
} from '../models/review.model';
import { environment } from '../../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class ReviewService {
  private readonly http = inject(HttpClient);
  private readonly API_URL = environment.apiUrl;

  createUserReview(request: CreateUserReviewRequest): Observable<ApiResponse<Review>> {
    return this.http.post<ApiResponse<Review>>(`${this.API_URL}/Reviews/user`, request);
  }

  getUserReviews(userId: string, page: number = 1, pageSize: number = 20): Observable<ApiResponse<PaginatedReviews>> {
    return this.http.get<ApiResponse<PaginatedReviews>>(`${this.API_URL}/Reviews/user/${userId}?page=${page}&pageSize=${pageSize}`);
  }

  getUserRating(userId: string): Observable<ApiResponse<UserRating>> {
    return this.http.get<ApiResponse<UserRating>>(`${this.API_URL}/Reviews/user/${userId}/rating`);
  }

  checkUserReviewed(targetUserId: string, authorId: string): Observable<ApiResponse<{ hasReviewed: boolean }>> {
    return this.http.get<ApiResponse<{ hasReviewed: boolean }>>(`${this.API_URL}/Reviews/user/${targetUserId}/check/${authorId}`);
  }

  getAssignmentReviewStatus(assignmentId: string): Observable<ApiResponse<AssignmentReview>> {
    return this.http.get<ApiResponse<AssignmentReview>>(`${this.API_URL}/Reviews/assignment/${assignmentId}/status`);
  }

  createReview(request: CreateReviewRequest): Observable<ApiResponse<Review>> {
    return this.http.post<ApiResponse<Review>>(`${this.API_URL}/Reviews`, request);
  }

  getAppReviews(): Observable<ApiResponse<AppReviewsResponse>> {
    return this.http.get<ApiResponse<AppReviewsResponse>>(`${this.API_URL}/AppReviews`);
  }

  createAppReview(request: CreateAppReviewRequest): Observable<ApiResponse<Review>> {
    return this.http.post<ApiResponse<Review>>(`${this.API_URL}/AppReviews`, request);
  }

  markAppReviewHelpful(reviewId: string): Observable<ApiResponse<Review>> {
    return this.http.post<ApiResponse<Review>>(`${this.API_URL}/AppReviews/${reviewId}/helpful`, {});
  }

  getPendingAppReviews(): Observable<ApiResponse<Review[]>> {
    return this.http.get<ApiResponse<Review[]>>(`${this.API_URL}/AppReviews/pending`);
  }

  moderateAppReview(reviewId: string, request: AdminReviewRequest): Observable<ApiResponse<Review>> {
    return this.http.post<ApiResponse<Review>>(`${this.API_URL}/AppReviews/${reviewId}/review`, request);
  }
}
