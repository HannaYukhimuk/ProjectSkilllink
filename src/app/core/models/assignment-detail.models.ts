export enum WorkerStatus {
  Available = 0,
  InProgress = 1,
  Completed = 2,
  Declined = 3,
  OnReview = 4,
  ChangesRequested = 5
}

export interface StatusHistory {
  id: string;
  oldStatus: string;
  newStatus: string;
  changedBy: string;
  comment?: string;
  changedAt: Date;
}
