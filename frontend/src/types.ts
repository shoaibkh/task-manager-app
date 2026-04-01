export type AuthUser = {
  id: string;
  name: string;
  email: string;
};

export type TaskStatus = 'PENDING' | 'IN_PROGRESS' | 'COMPLETED';

export type Task = {
  id: string;
  title: string;
  description: string;
  status: TaskStatus;
  statusLabel?: string;
  dueDate: string;
  createdAt: string;
  updatedAt: string;
};

export type ApiResponse<T> = {
  message?: string;
} & T;
