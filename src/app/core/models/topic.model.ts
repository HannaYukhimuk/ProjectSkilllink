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

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}
