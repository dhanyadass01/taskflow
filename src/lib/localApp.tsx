import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import type { Task, TaskStatus, UserProfile } from '@/types';

const STORAGE_KEYS = {
  users: 'taskflow.local.users',
  currentUser: 'taskflow.local.currentUser',
  tasks: 'taskflow.local.tasks',
} as const;

type PersistedUser = UserProfile & { password: string };

export type LocalUser = UserProfile;

export type TaskInput = {
  title: string;
  description: string;
  status: TaskStatus;
  dueDate?: Date | null;
};

export type TaskUpdates = Partial<Pick<Task, 'title' | 'description' | 'status'>> & {
  dueDate?: Date | null;
};

type LocalAppContextValue = {
  user: LocalUser | null;
  loading: boolean;
  tasks: Task[];
  signIn: (username: string, password: string) => Promise<void>;
  signUp: (username: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  createTask: (input: TaskInput) => Promise<void>;
  updateTask: (taskId: string, updates: TaskUpdates) => Promise<void>;
  deleteTask: (taskId: string) => Promise<void>;
  moveTask: (taskId: string, status: TaskStatus) => Promise<void>;
};

const LocalAppContext = createContext<LocalAppContextValue | null>(null);

function safeRandomId() {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID();
  }

  return `local-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function readJson<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') {
    return fallback;
  }

  const raw = window.localStorage.getItem(key);
  if (!raw) {
    return fallback;
  }

  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson(key: string, value: unknown) {
  if (typeof window === 'undefined') {
    return;
  }

  window.localStorage.setItem(key, JSON.stringify(value));
}

function getTimestamp(value?: string | null) {
  if (!value) {
    return null;
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return null;
  }

  return {
    toDate: () => date,
  };
}

function serializeTimestamp(value: unknown) {
  if (!value) {
    return null;
  }

  if (typeof value === 'object' && value !== null && 'toDate' in value && typeof (value as { toDate?: () => Date }).toDate === 'function') {
    return (value as { toDate: () => Date }).toDate().toISOString();
  }

  if (value instanceof Date) {
    return value.toISOString();
  }

  if (typeof value === 'string') {
    return value;
  }

  return null;
}

function reviveTask(raw: any): Task {
  return {
    id: String(raw.id),
    title: String(raw.title ?? ''),
    description: String(raw.description ?? ''),
    status: raw.status as TaskStatus,
    dueDate: getTimestamp(raw.dueDate),
    userId: String(raw.userId ?? ''),
    createdAt: getTimestamp(raw.createdAt),
    updatedAt: getTimestamp(raw.updatedAt),
    completedAt: getTimestamp(raw.completedAt) ?? undefined,
    order: Number(raw.order ?? Date.now()),
  };
}

function serializeTask(task: Task) {
  return {
    ...task,
    dueDate: serializeTimestamp(task.dueDate),
    createdAt: serializeTimestamp(task.createdAt),
    updatedAt: serializeTimestamp(task.updatedAt),
    completedAt: serializeTimestamp(task.completedAt),
  };
}

function reviveUser(raw: any): LocalUser | null {
  if (!raw || typeof raw !== 'object') {
    return null;
  }

  return {
    uid: String(raw.uid ?? ''),
    email: String(raw.email ?? ''),
    displayName: raw.displayName ?? null,
    photoURL: raw.photoURL ?? null,
    role: raw.role === 'admin' ? 'admin' : 'user',
    createdAt: raw.createdAt ?? new Date().toISOString(),
  };
}

function stripPassword(user: PersistedUser): LocalUser {
  const { password: _password, ...safeUser } = user;
  return safeUser;
}

function getAllPersistedUsers() {
  return readJson<PersistedUser[]>(STORAGE_KEYS.users, []);
}

function saveAllPersistedUsers(users: PersistedUser[]) {
  writeJson(STORAGE_KEYS.users, users);
}

function getAllTasks() {
  return readJson<any[]>(STORAGE_KEYS.tasks, []).map(reviveTask);
}

function saveAllTasks(tasks: Task[]) {
  writeJson(STORAGE_KEYS.tasks, tasks.map(serializeTask));
}

function loadTasksForUser(userId: string) {
  return getAllTasks().filter((task) => task.userId === userId);
}

function persistUserTasks(userId: string, nextTasks: Task[]) {
  const allTasks = getAllTasks();
  const otherTasks = allTasks.filter((task) => task.userId !== userId);
  saveAllTasks([...otherTasks, ...nextTasks]);
}

function makeAuthError(code: string, message: string) {
  const error = new Error(message) as Error & { code?: string };
  error.code = code;
  return error;
}

export function LocalAppProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<LocalUser | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const storedUser = reviveUser(readJson<PersistedUser | null>(STORAGE_KEYS.currentUser, null));
    if (storedUser) {
      setUser(storedUser);
      setTasks(loadTasksForUser(storedUser.uid));
    }

    setLoading(false);
  }, []);

  const syncUser = (nextUser: LocalUser | null) => {
    setUser(nextUser);

    if (nextUser) {
      writeJson(STORAGE_KEYS.currentUser, nextUser);
      setTasks(loadTasksForUser(nextUser.uid));
    } else {
      window.localStorage.removeItem(STORAGE_KEYS.currentUser);
      setTasks([]);
    }
  };

  const signIn = async (username: string, password: string) => {
    const normalizedUsername = username.trim().toLowerCase();
    if (!normalizedUsername) {
      throw makeAuthError('auth/invalid-email', 'Username is required.');
    }

    const users = getAllPersistedUsers();
    const existing = users.find((item) => item.email.toLowerCase() === normalizedUsername);

    if (!existing) {
      throw makeAuthError('auth/user-not-found', 'No account found for this username.');
    }

    if (existing.password !== password) {
      throw makeAuthError('auth/wrong-password', 'Incorrect password.');
    }

    syncUser(stripPassword(existing));
  };

  const signUp = async (username: string, password: string) => {
    const normalizedUsername = username.trim().toLowerCase();
    if (!normalizedUsername) {
      throw makeAuthError('auth/invalid-email', 'Username is required.');
    }

    if (password.length < 6) {
      throw makeAuthError('auth/weak-password', 'Password should be at least 6 characters.');
    }

    const users = getAllPersistedUsers();
    const exists = users.some((item) => item.email.toLowerCase() === normalizedUsername);

    if (exists) {
      throw makeAuthError('auth/email-already-in-use', 'That username is already in use.');
    }

    const newUser: PersistedUser = {
      uid: safeRandomId(),
      email: normalizedUsername,
      displayName: normalizedUsername,
      photoURL: null,
      role: 'user',
      createdAt: new Date().toISOString(),
      password,
    };

    saveAllPersistedUsers([...users, newUser]);
    syncUser(stripPassword(newUser));
  };

  const signOut = async () => {
    syncUser(null);
  };

  const updateCurrentUserTasks = (nextTasks: Task[]) => {
    if (!user) {
      setTasks(nextTasks);
      return;
    }

    setTasks(nextTasks);
    persistUserTasks(user.uid, nextTasks);
  };

  const createTask = async (input: TaskInput) => {
    if (!user) {
      throw new Error('No active user.');
    }

    const now = new Date().toISOString();
    const newTask: Task = {
      id: safeRandomId(),
      title: input.title,
      description: input.description,
      status: input.status,
      dueDate: input.dueDate ? getTimestamp(input.dueDate.toISOString()) : null,
      userId: user.uid,
      createdAt: getTimestamp(now),
      updatedAt: getTimestamp(now),
      completedAt: input.status === 'Completed' ? getTimestamp(now) : undefined,
      order: Date.now(),
    };

    updateCurrentUserTasks([...tasks, newTask]);
  };

  const updateTask = async (taskId: string, updates: TaskUpdates) => {
    if (!user) {
      throw new Error('No active user.');
    }

    const nextTasks = tasks.map((task) => {
      if (task.id !== taskId) {
        return task;
      }

      const nextStatus = updates.status ?? task.status;
      const wasCompleted = task.status === 'Completed';
      const isCompleted = nextStatus === 'Completed';
      const completedAt = isCompleted && !wasCompleted
        ? getTimestamp(new Date().toISOString())
        : !isCompleted && wasCompleted
          ? null
          : task.completedAt;

      return {
        ...task,
        title: updates.title ?? task.title,
        description: updates.description ?? task.description,
        status: nextStatus,
        dueDate: updates.dueDate === undefined ? task.dueDate : updates.dueDate ? getTimestamp(updates.dueDate.toISOString()) : null,
        updatedAt: getTimestamp(new Date().toISOString()),
        completedAt: completedAt ?? undefined,
      };
    });

    updateCurrentUserTasks(nextTasks);
  };

  const deleteTask = async (taskId: string) => {
    if (!user) {
      throw new Error('No active user.');
    }

    updateCurrentUserTasks(tasks.filter((task) => task.id !== taskId));
  };

  const moveTask = async (taskId: string, status: TaskStatus) => {
    await updateTask(taskId, { status });
  };

  const value = useMemo<LocalAppContextValue>(() => ({
    user,
    loading,
    tasks,
    signIn,
    signUp,
    signOut,
    createTask,
    updateTask,
    deleteTask,
    moveTask,
  }), [user, loading, tasks]);

  return <LocalAppContext.Provider value={value}>{children}</LocalAppContext.Provider>;
}

export function useLocalApp() {
  const context = useContext(LocalAppContext);
  if (!context) {
    throw new Error('useLocalApp must be used within a LocalAppProvider');
  }

  return context;
}

export function toTaskDate(value: unknown) {
  if (!value) {
    return null;
  }

  if (typeof value === 'object' && value !== null && 'toDate' in value && typeof (value as { toDate?: () => Date }).toDate === 'function') {
    return (value as { toDate: () => Date }).toDate();
  }

  if (value instanceof Date) {
    return value;
  }

  if (typeof value === 'string') {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? null : date;
  }

  return null;
}
