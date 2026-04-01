import type { AuthUser, Task, TaskStatus } from './types';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000/api';

type Credentials = { email: string; password: string };
type RegisterPayload = { name: string; email: string; password: string };

function getToken() {
  return localStorage.getItem('task_token') || '';
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
      ...(getToken() ? { Authorization: `Bearer ${getToken()}` } : {}),
    },
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.message || 'Something went wrong');
  }
  return data as T;
}

export async function register(payload: RegisterPayload) {
  return request<{ user: AuthUser; token: string }>('/auth/register', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function login(payload: Credentials) {
  return request<{ user: AuthUser; token: string }>('/auth/login', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function me() {
  return request<{ user: AuthUser }>('/auth/me');
}

export async function getTasks() {
  return request<{ tasks: Task[] }>('/tasks');
}

export async function createTask(payload: {
  title: string;
  description: string;
  status?: TaskStatus;
  dueDate: string;
}) {
  return request<{ task: Task }>('/tasks', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function updateTask(id: string, payload: Partial<{
  title: string;
  description: string;
  status: TaskStatus;
  dueDate: string;
}>) {
  return request<{ task: Task }>(`/tasks/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export async function deleteTask(id: string) {
  return request<{ message: string }>(`/tasks/${id}`, {
    method: 'DELETE',
  });
}

export function saveAuth(token: string, user: AuthUser) {
  localStorage.setItem('task_token', token);
  localStorage.setItem('task_user', JSON.stringify(user));
}

export function clearAuth() {
  localStorage.removeItem('task_token');
  localStorage.removeItem('task_user');
}

export function getStoredUser(): AuthUser | null {
  const raw = localStorage.getItem('task_user');
  if (!raw) return null;
  try {
    return JSON.parse(raw) as AuthUser;
  } catch {
    return null;
  }
}
