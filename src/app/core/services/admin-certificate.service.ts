import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { ApiResponse } from '../models/topic.model';
import { Certificate } from './profile.service';
import { environment } from '../../../environments/environment';

export interface UpdateCertificateStatusRequest {
  isApproved: boolean;
  rejectionReason?: string;
}

@Injectable({
  providedIn: 'root'
})
export class AdminCertificateService {
  private readonly http = inject(HttpClient);
  private readonly API_URL = environment.apiUrl;

  getPendingCertificates(): Observable<ApiResponse<Certificate[]>> {
    return this.http.get<ApiResponse<Certificate[]>>(`${this.API_URL}/admin/certificates/pending`);
  }

  reviewCertificate(certificateId: string, request: UpdateCertificateStatusRequest): Observable<ApiResponse<Certificate>> {
    return this.http.post<ApiResponse<Certificate>>(`${this.API_URL}/admin/certificates/${certificateId}/review`, request);
  }
}
