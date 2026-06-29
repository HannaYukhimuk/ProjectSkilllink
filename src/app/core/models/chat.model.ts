export interface ChatRoom {
  id: string;
  assignmentId: string;
  assignmentTitle: string;
  otherUserId: string;
  otherUserLogin: string;
  otherUserAvatar?: string;
  lastMessage?: string;
  lastMessageAt?: Date;
  unreadCount: number;
}

export interface ChatMessage {
  id: string;
  assignmentId: string;
  senderId: string;
  senderName: string;
  senderLogin?: string;
  receiverId?: string;
  receiverLogin?: string;
  content: string;
  message?: string;
  isRead: boolean;
  status?: string;
  sentAt: Date;
  deliveredAt?: Date;
  readAt?: Date;
  isEdited?: boolean;
  isMine?: boolean;
  isDeleted?: boolean;
}

export interface SendMessageRequest {
  assignmentId: string;
  receiverId: string;
  message: string;
}

export interface PaginatedMessages {
  items: ChatMessage[];
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
}
