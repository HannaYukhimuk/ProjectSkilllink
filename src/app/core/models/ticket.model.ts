export interface Ticket {
  id: string;
  userId: string;
  userLogin: string;
  title: string;
  message: string;
  type: 'Complaint' | 'Question' | 'Suggestion' | 'Technical' | 'Other';
  priority: 'Low' | 'Medium' | 'High' | 'Urgent';
  status: 'Open' | 'InProgress' | 'Resolved' | 'Closed';
  attachments: string[];
  createdAt: Date;
  resolvedAt?: Date;
  assignedToAdminId?: string;
  assignedToAdminLogin?: string;
  adminResponse?: string;
  isChatCreated: boolean;
  chatRoomId?: string;
  comments: TicketComment[];
  participants: TicketParticipant[];
}

export interface TicketComment {
  id: string;
  ticketId: string;
  userId: string;
  userLogin: string;
  message: string;
  createdAt: Date;
  isAdminResponse: boolean;
}

export interface TicketParticipant {
  id: string;
  ticketId: string;
  userId: string;
  userLogin: string;
  addedAt: Date;
}

export interface CreateTicketRequest {
  title: string;
  message: string;
  type: string;
  priority: string;
  attachments?: string[];
}

export interface AddCommentRequest {
  message: string;
}

export interface AddParticipantRequest {
  userId: string;
}
