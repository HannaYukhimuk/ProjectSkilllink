import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { ApiResponse } from '../models/topic.model';
import { ChatRoom, ChatMessage, SendMessageRequest, PaginatedMessages } from '../models/chat.model';
import { environment } from '../../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class ChatService {
  private readonly http = inject(HttpClient);
  private readonly API_URL = environment.apiUrl;

  getMyChatRooms(): Observable<ApiResponse<ChatRoom[]>> {
    return this.http.get<ApiResponse<ChatRoom[]>>(`${this.API_URL}/Chat/rooms`);
  }

  getMessages(assignmentId: string, page: number = 1, pageSize: number = 50): Observable<ApiResponse<PaginatedMessages>> {
    return this.http.get<ApiResponse<PaginatedMessages>>(`${this.API_URL}/Chat/assignment/${assignmentId}/messages?page=${page}&pageSize=${pageSize}`);
  }

  sendMessage(request: { assignmentId: string; content: string }): Observable<ApiResponse<ChatMessage>> {
    return this.http.post<ApiResponse<ChatMessage>>(`${this.API_URL}/Chat/send`, request);
  }

  markAllAsRead(assignmentId: string): Observable<ApiResponse<any>> {
    return this.http.post<ApiResponse<any>>(`${this.API_URL}/Chat/assignment/${assignmentId}/read`, {});
  }
}
