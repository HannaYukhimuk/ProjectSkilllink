import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { ApiResponse } from '../models/topic.model';
import {
  Ticket,
  TicketComment,
  CreateTicketRequest,
  AddCommentRequest,
  AddParticipantRequest,
  TicketParticipant
} from '../models/ticket.model';
import { environment } from '../../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class TicketService {
  private readonly http = inject(HttpClient);
  private readonly API_URL = environment.apiUrl;

  createTicket(request: CreateTicketRequest): Observable<ApiResponse<Ticket>> {
    return this.http.post<ApiResponse<Ticket>>(`${this.API_URL}/Tickets`, request);
  }

  getMyTickets(): Observable<ApiResponse<Ticket[]>> {
    return this.http.get<ApiResponse<Ticket[]>>(`${this.API_URL}/Tickets/my`);
  }

  getTicketById(id: string): Observable<ApiResponse<Ticket>> {
    return this.http.get<ApiResponse<Ticket>>(`${this.API_URL}/Tickets/${id}`);
  }

  addComment(ticketId: string, request: AddCommentRequest): Observable<ApiResponse<TicketComment>> {
    return this.http.post<ApiResponse<TicketComment>>(`${this.API_URL}/Tickets/${ticketId}/comments`, request);
  }

  getAllTickets(status?: string): Observable<ApiResponse<Ticket[]>> {
    let url = `${this.API_URL}/Admin/Tickets`;
    if (status) url += `?status=${status}`;
    return this.http.get<ApiResponse<Ticket[]>>(url);
  }

  assignToMe(ticketId: string): Observable<ApiResponse<Ticket>> {
    return this.http.post<ApiResponse<Ticket>>(`${this.API_URL}/Admin/Tickets/${ticketId}/assign`, {});
  }

  resolveTicket(ticketId: string, response?: string): Observable<ApiResponse<Ticket>> {
    return this.http.post<ApiResponse<Ticket>>(`${this.API_URL}/Admin/Tickets/${ticketId}/resolve`, { response });
  }

  closeTicket(ticketId: string): Observable<ApiResponse<Ticket>> {
    return this.http.post<ApiResponse<Ticket>>(`${this.API_URL}/Admin/Tickets/${ticketId}/close`, {});
  }

  createChatFromTicket(ticketId: string): Observable<ApiResponse<{ chatRoomId: string }>> {
    return this.http.post<ApiResponse<{ chatRoomId: string }>>(`${this.API_URL}/Admin/Tickets/${ticketId}/create-chat`, {});
  }

  addParticipant(ticketId: string, request: AddParticipantRequest): Observable<ApiResponse<TicketParticipant>> {
    return this.http.post<ApiResponse<TicketParticipant>>(`${this.API_URL}/Admin/Tickets/${ticketId}/participants`, request);
  }

  getAvailableUsers(): Observable<ApiResponse<{ id: string; login: string; role: string }[]>> {
    return this.http.get<ApiResponse<{ id: string; login: string; role: string }[]>>(`${this.API_URL}/Admin/Tickets/available-users`);
  }
}
