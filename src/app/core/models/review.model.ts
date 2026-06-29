export interface Review {
  id: string;
  assignmentId?: string;
  assignmentTitle?: string;
  authorId: string;
  authorLogin: string;
  targetUserId?: string;
  targetUserLogin?: string;
  type: 'User' | 'App';
  grade: number;
  comment: string;
  pros?: string;
  cons?: string;
  status: 'Pending' | 'Approved' | 'Rejected';
  rejectionReason?: string;
  helpfulCount: number;
  isHelpfulByUser: boolean;
  createdAt: Date;
  updatedAt?: Date;
  reviewedAt?: Date;
}

export interface CreateReviewRequest {
  assignmentId?: string;
  targetUserId?: string;
  grade: number;
  comment: string;
  pros?: string;
  cons?: string;
}

export interface UpdateReviewRequest {
  grade: number;
  comment: string;
}

export interface AppReviewsResponse {
  approved: Review[];
  myReviews: Review[];
  averageRating: number;
  totalCount: number;
  distribution: Record<number, number>;
}

export interface PaginatedReviews {
  items: Review[];
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface UserRating {
  userId: string;
  userLogin: string;
  averageRating: number;
  totalReviews: number;
  ratingDistribution: Record<number, number>;
}

export interface AssignmentReview {
  assignmentId: string;
  assignmentTitle: string;
  authorReview?: Review;
  executorReview?: Review;
  canReview: boolean;
}

export interface AdminReviewRequest {
  isApproved: boolean;
  rejectionReason?: string;
}

export interface CreateUserReviewRequest {
  targetUserId: string;
  grade: number;
  comment: string;
}

export interface CreateUserReviewRequest {
  targetUserId: string;
  grade: number;
  comment: string;
}

export interface CreateAppReviewRequest {
  grade: number;
  comment: string;
  pros?: string;
  cons?: string;
}

export interface UpdateReviewRequest {
  grade: number;
  comment: string;
}
