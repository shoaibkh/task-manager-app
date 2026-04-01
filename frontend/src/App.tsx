import { useEffect, useMemo, useState } from 'react';
import {
  clearAuth,
  createTask,
  deleteTask,
  getStoredUser,
  getTasks,
  login,
  me,
  register,
  saveAuth,
  updateTask,
} from './api';
import type { AuthUser, Task, TaskStatus } from './types';

const emptyTaskForm = {
  title: '',
  description: '',
  status: 'PENDING' as TaskStatus,
  dueDate: '',
};

function formatDate(value: string) {
  return new Date(value).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

function statusLabel(status: TaskStatus) {
  switch (status) {
    case 'PENDING':
      return 'Pending';
    case 'IN_PROGRESS':
      return 'In Progress';
    case 'COMPLETED':
      return 'Completed';
  }
}

function statusClass(status: TaskStatus) {
  switch (status) {
    case 'PENDING':
      return 'pending';
    case 'IN_PROGRESS':
      return 'inprogress';
    case 'COMPLETED':
      return 'completed';
  }
}

export default function App() {
  const [user, setUser] = useState<AuthUser | null>(() => getStoredUser());
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ type: 'error' | 'success'; text: string } | null>(null);
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [authForm, setAuthForm] = useState({ name: '', email: '', password: '' });
  const [taskForm, setTaskForm] = useState(emptyTaskForm);
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);

  const sortedTasks = useMemo(() => tasks, [tasks]);

  async function refreshTasks() {
    const data = await getTasks();
    setTasks(data.tasks);
  }

  useEffect(() => {
    if (!user) return;
    refreshTasks().catch((error: unknown) => {
      setMessage({ type: 'error', text: error instanceof Error ? error.message : 'Failed to load tasks' });
    });
  }, [user]);

  useEffect(() => {
    const token = localStorage.getItem('task_token');
    if (!token) return;
    me()
      .then((data) => {
        setUser(data.user);
      })
      .catch(() => {
        clearAuth();
        setUser(null);
      });
  }, []);

  async function handleAuthSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setMessage(null);

    try {
      if (authMode === 'register') {
        const data = await register({
          name: authForm.name,
          email: authForm.email,
          password: authForm.password,
        });
        saveAuth(data.token, data.user);
        setUser(data.user);
        setMessage({ type: 'success', text: 'Registration successful' });
      } else {
        const data = await login({
          email: authForm.email,
          password: authForm.password,
        });
        saveAuth(data.token, data.user);
        setUser(data.user);
        setMessage({ type: 'success', text: 'Login successful' });
      }
    } catch (error) {
      setMessage({
        type: 'error',
        text: error instanceof Error ? error.message : 'Authentication failed',
      });
    } finally {
      setLoading(false);
    }
  }

  const getLocalDateTimeMin = () => {
    const now = new Date();
    const offset = now.getTimezoneOffset();
    const local = new Date(now.getTime() - offset * 60 * 1000);
    return local.toISOString().slice(0, 16);
  };

  async function handleCreateTask(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setMessage(null);

    try {
      await createTask({
        title: taskForm.title,
        description: taskForm.description,
        status: taskForm.status,
        dueDate: new Date(taskForm.dueDate).toISOString(),
      });
      setTaskForm(emptyTaskForm);
      await refreshTasks();
      setMessage({ type: 'success', text: 'Task created and Slack notification sent' });
    } catch (error) {
      setMessage({ type: 'error', text: error instanceof Error ? error.message : 'Failed to create task' });
    } finally {
      setLoading(false);
    }
  }

  async function handleUpdateTaskStatus(task: Task, status: TaskStatus) {
    try {
      const data = await updateTask(task.id, { status });
      setTasks((current) => current.map((item) => (item.id === task.id ? data.task : item)));
      setMessage({ type: 'success', text: 'Task status updated' });
    } catch (error) {
      setMessage({ type: 'error', text: error instanceof Error ? error.message : 'Failed to update task' });
    }
  }

  async function handleDeleteTask(taskId: string) {
    try {
      await deleteTask(taskId);
      setTasks((current) => current.filter((item) => item.id !== taskId));
      setMessage({ type: 'success', text: 'Task deleted' });
    } catch (error) {
      setMessage({ type: 'error', text: error instanceof Error ? error.message : 'Failed to delete task' });
    }
  }

  function logout() {
    clearAuth();
    setUser(null);
    setTasks([]);
    setMessage(null);
  }

  if (!user) {
    return (
      <div className="app">
        <div className="hero">
          <div>
            <h1>Task Management App</h1>
            <p>React, Node.js, MySQL, Prisma, JWT auth, and Slack task alerts.</p>
          </div>
          <div className="badge">Authentication required</div>
        </div>

        <div className="grid" style={{ gridTemplateColumns: '1fr' }}>
          <div className="card" style={{ maxWidth: 520, margin: '0 auto', width: '100%' }}>
            <div className="auth-tabs">
              <button className={`btn ${authMode === 'login' ? 'primary' : ''}`} onClick={() => setAuthMode('login')}>
                Login
              </button>
              <button className={`btn ${authMode === 'register' ? 'primary' : ''}`} onClick={() => setAuthMode('register')}>
                Register
              </button>
            </div>

            {message ? <div className={`message ${message.type}`}>{message.text}</div> : null}

            <form className="form" onSubmit={handleAuthSubmit}>
              {authMode === 'register' ? (
                <input
                  className="input"
                  placeholder="Full name"
                  value={authForm.name}
                  onChange={(e) => setAuthForm((current) => ({ ...current, name: e.target.value }))}
                />
              ) : null}
              <input
                className="input"
                placeholder="Email"
                type="email"
                value={authForm.email}
                onChange={(e) => setAuthForm((current) => ({ ...current, email: e.target.value }))}
              />
              <input
                className="input"
                placeholder="Password"
                type="password"
                value={authForm.password}
                onChange={(e) => setAuthForm((current) => ({ ...current, password: e.target.value }))}
              />
              <button className="btn primary" type="submit" disabled={loading}>
                {loading ? 'Please wait...' : authMode === 'register' ? 'Create account' : 'Sign in'}
              </button>
            </form>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="app">
      <div className="hero">
        <div>
          <h1>Task Management App</h1>
          <p>Welcome back, {user.name}. Manage your tasks and keep Slack in sync.</p>
        </div>
        <div className="actions">
          <div className="badge">{user.email}</div>
          <button className="btn ghost" onClick={logout}>Logout</button>
        </div>
      </div>

      {message ? <div className={`message ${message.type}`}>{message.text}</div> : null}

      <div className="grid">
        <div className="card">
          <h2>Create Task</h2>
          <form className="form" onSubmit={handleCreateTask}>
            <input
              className="input"
              placeholder="Task title"
              value={taskForm.title}
              onChange={(e) => setTaskForm((current) => ({ ...current, title: e.target.value }))}
            />
            <textarea
              className="textarea"
              placeholder="Task description"
              value={taskForm.description}
              onChange={(e) => setTaskForm((current) => ({ ...current, description: e.target.value }))}
            />
            <select
              className="select"
              value={taskForm.status}
              onChange={(e) => setTaskForm((current) => ({ ...current, status: e.target.value as TaskStatus }))}
            >
              <option value="PENDING">Pending</option>
              <option value="IN_PROGRESS">In Progress</option>
              <option value="COMPLETED">Completed</option>
            </select>
            <input
              className="input"
              type="datetime-local"
              value={taskForm.dueDate}
              min={getLocalDateTimeMin()}
              onChange={(e) => setTaskForm((current) => ({ ...current, dueDate: e.target.value }))}
            />
            <button className="btn primary" type="submit" disabled={loading}>
              {loading ? 'Saving...' : 'Create Task'}
            </button>
          </form>
        </div>

        <div className="card">
          <div className="header-row">
            <h2>Your Tasks</h2>
            <div className="small">{sortedTasks.length} total</div>
          </div>

          <div className="tasks">
            {sortedTasks.length === 0 ? (
              <div className="small">No tasks yet. Create your first task on the left.</div>
            ) : (
              sortedTasks.map((task) => (
                <div className="task" key={task.id}>
                  <div className="task-top">
                    <div>
                      <h3>{task.title}</h3>
                      <p>{task.description}</p>
                    </div>
                    <span className={`pill ${statusClass(task.status)}`}>{statusLabel(task.status)}</span>
                  </div>

                  <div className="meta">
                    <span>Due: {formatDate(task.dueDate)}</span>
                    <span>Created: {formatDate(task.createdAt)}</span>
                  </div>

                  <div className="actions">
                    <select
                      className="select"
                      value={task.status}
                      onChange={(e) => handleUpdateTaskStatus(task, e.target.value as TaskStatus)}
                      style={{ maxWidth: 180 }}
                    >
                      <option value="PENDING">Pending</option>
                      <option value="IN_PROGRESS">In Progress</option>
                      <option value="COMPLETED">Completed</option>
                    </select>
                    <button className="btn danger" onClick={() => handleDeleteTask(task.id)}>
                      Delete
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
