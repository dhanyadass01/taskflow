export type TaskStatus = 'Pending' | 'In Progress' | 'Completed';

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string | null;
  photoURL: string | null;
  role: 'admin' | 'user';
  createdAt: any;
}

export interface Task {
  id: string;
  title: string;
  description: string;
  status: TaskStatus;
  dueDate: any;
  userId: string;
  createdAt: any;
  updatedAt: any;
  completedAt?: any;
  order: number;
}
