import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { ApiResponse } from '../models/topic.model';
import { environment } from '../../../environments/environment';

export interface UserProfileExtended {
  fullName: string;
  avatarUrl?: string;
  bio?: string;
  contactInfo?: string;
  location?: string;
  phoneNumber?: string;
  website?: string;
  birthDate?: Date;
  profession?: string;
  company?: string;
  rating: number;
  completedTasksCount: number;
  photos: UserPhoto[];
  certificates: Certificate[];
}

export interface UserPhoto {
  id: string;
  url: string;
  isAvatar: boolean;
  sortOrder: number;
  uploadedAt: Date;
}

export interface Certificate {
  id: string;
  title: string;
  issuer?: string;
  issueDate?: Date;
  credentialUrl?: string;
  fileUrl: string;
  status: 'Pending' | 'Approved' | 'Rejected';
  rejectionReason?: string;
  createdAt: Date;
  reviewedAt?: Date;
  _notificationShown?: boolean;
}

export interface UpdateFullProfileRequest {
  fullName?: string;
  bio?: string;
  contactInfo?: string;
  location?: string;
  phoneNumber?: string;
  website?: string;
  birthDate?: Date;
  profession?: string;
  company?: string;
}

export interface AddPhotoRequest {
  url: string;
  isAvatar: boolean;
}

export interface CreateCertificateRequest {
  title: string;
  issuer?: string;
  issueDate?: Date;
  credentialUrl?: string;
  fileUrl: string;
}

@Injectable({
  providedIn: 'root'
})
export class ProfileService {
  private readonly http = inject(HttpClient);
  private readonly API_URL = environment.apiUrl;

  getMyProfile(): Observable<ApiResponse<UserProfileExtended>> {
    return this.http.get<ApiResponse<UserProfileExtended>>(`${this.API_URL}/Profile/me`);
  }

  updateMyProfile(request: UpdateFullProfileRequest): Observable<ApiResponse<UserProfileExtended>> {
    return this.http.put<ApiResponse<UserProfileExtended>>(`${this.API_URL}/Profile/me`, request);
  }

  addPhoto(request: AddPhotoRequest): Observable<ApiResponse<UserPhoto>> {
    return this.http.post<ApiResponse<UserPhoto>>(`${this.API_URL}/Profile/me/photos`, request);
  }

  getMyCertificates(): Observable<ApiResponse<Certificate[]>> {
    return this.http.get<ApiResponse<Certificate[]>>(`${this.API_URL}/Profile/me/certificates`);
  }

  addCertificate(request: CreateCertificateRequest): Observable<ApiResponse<Certificate>> {
    return this.http.post<ApiResponse<Certificate>>(`${this.API_URL}/Profile/me/certificates`, request);
  }

  deleteCertificate(certificateId: string): Observable<ApiResponse<any>> {
    return this.http.delete<ApiResponse<any>>(`${this.API_URL}/Profile/me/certificates/${certificateId}`);
  }
}
