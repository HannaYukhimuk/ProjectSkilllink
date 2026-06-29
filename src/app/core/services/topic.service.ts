import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { ApiResponse } from '../models/topic.model';
import { environment } from '../../../environments/environment';

export interface Topic {
  id: number;
  name: string;
  description?: string;
  parentTopicId?: number;
  createdAt: Date;
  updatedAt?: Date;
  subTopics?: Topic[];
}

export interface CreateTopicRequest {
  name: string;
  description?: string;
  parentTopicId?: number;
}

export interface UpdateTopicRequest {
  name: string;
  description?: string;
  parentTopicId?: number;
}

export interface TopicUsageStat {
  topicId: number;
  topicName: string;
  usageCount: number;
  percentage: number;
}

export interface TopicStatistics {
  totalTopics: number;
  totalUsage: number;
  averagePopularity: number;
  popularTopics: TopicUsageStat[];
  unpopularTopics: TopicUsageStat[];
}

@Injectable({
  providedIn: 'root'
})
export class TopicService {
  private readonly http = inject(HttpClient);
  private readonly API_URL = environment.apiUrl;

  getAllTopics(): Observable<ApiResponse<Topic[]>> {
    return this.http.get<ApiResponse<Topic[]>>(`${this.API_URL}/Topics`);
  }

  getRootTopics(): Observable<ApiResponse<Topic[]>> {
    return this.http.get<ApiResponse<Topic[]>>(`${this.API_URL}/Topics/root`);
  }

  createTopic(request: CreateTopicRequest): Observable<ApiResponse<Topic>> {
    return this.http.post<ApiResponse<Topic>>(`${this.API_URL}/Topics`, request);
  }

  updateTopic(id: number, request: UpdateTopicRequest): Observable<ApiResponse<Topic>> {
    return this.http.put<ApiResponse<Topic>>(`${this.API_URL}/Topics/${id}`, request);
  }

  deleteTopic(id: number): Observable<ApiResponse<any>> {
    return this.http.delete<ApiResponse<any>>(`${this.API_URL}/Topics/${id}`);
  }

  getTopicsStatistics(): Observable<ApiResponse<TopicStatistics>> {
    return this.http.get<ApiResponse<TopicStatistics>>(`${this.API_URL}/Topics/statistics`);
  }

  searchTopics(searchTerm: string): Observable<ApiResponse<Topic[]>> {
    return this.http.get<ApiResponse<Topic[]>>(`${this.API_URL}/Topics/search?searchTerm=${encodeURIComponent(searchTerm)}`);
  }
}
