import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, BehaviorSubject } from 'rxjs';
import { ApiResponse } from '../models/topic.model';
import { environment } from '../../../environments/environment';

export interface Notification {
  id: string;
  type: 'invitation' | 'response' | 'assignment_started' | 'assignment_completed' | 'review' | 'system';
  title: string;
  message: string;
  isRead: boolean;
  link?: string;
  createdAt: Date;
}

@Injectable({
  providedIn: 'root'
})
export class NotificationService {
  private readonly http = inject(HttpClient);
  private readonly API_URL = environment.apiUrl;

  private notificationsSubject = new BehaviorSubject<Notification[]>([]);

  private unreadCountSubject = new BehaviorSubject<number>(0);
  getMyNotifications(): Observable<ApiResponse<Notification[]>> {
    return this.http.get<ApiResponse<Notification[]>>(`${this.API_URL}/notifications/me`);
  }

  markAsRead(notificationId: string): Observable<ApiResponse<any>> {
    return this.http.post<ApiResponse<any>>(`${this.API_URL}/notifications/${notificationId}/read`, {});
  }

  markAllAsRead(): Observable<ApiResponse<any>> {
    return this.http.post<ApiResponse<any>>(`${this.API_URL}/notifications/read-all`, {});
  }
}
