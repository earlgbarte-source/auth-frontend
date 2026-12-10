import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { environment } from '../../../../environments/environment';

export interface TaskItem {
  id: string | number;
  title: string;
  description?: string | null;
  priority: 'Low' | 'Medium' | 'High';
  dueDate?: string | null;
  status: 'Pending' | 'Done' | 'Disabled';
}

@Component({
  selector: 'app-tasks',
  standalone: true,
  imports: [FormsModule, ReactiveFormsModule, RouterLink, RouterLinkActive],
  template: `
    <div class="shell">
      <header class="topbar">
        <div class="topbar-inner">
          <nav class="nav-left">
            <a routerLink="/dashboard" class="brand">Task Management</a>
            <a
              routerLink="/dashboard"
              routerLinkActive="active"
              [routerLinkActiveOptions]="{ exact: true }"
              class="nav-link"
            >
              Overview
            </a>
            <a
              routerLink="/tasks"
              routerLinkActive="active"
              class="nav-link"
            >
              Tasks
            </a>
          </nav>

          <div class="nav-right">
            <span class="user-meta">
              {{ displayName() }} · <strong>{{ displayRole() }}</strong>
            </span>
            <button type="button" class="btn-logout" (click)="auth.logout()">
              Logout
            </button>
          </div>
        </div>
      </header>

      <main class="container">
        <section class="card">
          <div class="card-top">
            <div>
              <h1>My Tasks</h1>
              <p class="stats">
                {{ totalCount() }} total · {{ pendingCount() }} Pending ·
                {{ doneCount() }} Done · {{ disabledCount() }} Disabled
              </p>
            </div>

            <div class="top-actions">
              <button
                type="button"
                class="btn-primary"
                (click)="toggleCreateForm()"
              >
                New Task
              </button>
              <button
                type="button"
                class="btn-secondary"
                [disabled]="summarizing()"
                (click)="onSummarize()"
              >
                {{ summarizing() ? 'Summarizing...' : 'Summarize with AI' }}
              </button>
              <button
                type="button"
                class="btn-secondary"
                [disabled]="loading()"
                (click)="onRefresh()"
              >
                {{ loading() ? 'Refreshing...' : 'Refresh' }}
              </button>
            </div>
          </div>

          @if (successMessage()) {
            <div class="alert-success">{{ successMessage() }}</div>
          }

          @if (formError()) {
            <div class="alert-error">{{ formError() }}</div>
          }

          @if (showCreateForm()) {
            <form
              [formGroup]="taskForm"
              (ngSubmit)="onSaveTask()"
              class="create-panel"
            >
              <div class="panel-title">
                {{ editingTaskId() !== null ? 'Edit Task' : 'Create New Task' }}
              </div>

              <div class="form-grid">
                <div class="field">
                  <label for="task-title">Title</label>
                  <input
                    id="task-title"
                    type="text"
                    formControlName="title"
                    placeholder="Complete Module 11 lab"
                  />
                </div>

                <div class="field">
                  <label for="task-priority">Priority</label>
                  <select id="task-priority" formControlName="priority">
                    <option value="Low">Low</option>
                    <option value="Medium">Medium</option>
                    <option value="High">High</option>
                  </select>
                </div>

                <div class="field">
                  <label for="task-due-date">Due Date (optional)</label>
                  <input
                    id="task-due-date"
                    type="date"
                    formControlName="dueDate"
                  />
                </div>
              </div>

              <div class="field description-field">
                <label for="task-description">Description (optional)</label>
                <textarea
                  id="task-description"
                  rows="3"
                  formControlName="description"
                  placeholder="Add task details..."
                ></textarea>
              </div>

              <div class="panel-actions">
                <button
                  type="submit"
                  class="btn-primary"
                  [disabled]="saving()"
                >
                  {{
                    saving()
                      ? 'Saving...'
                      : editingTaskId() !== null
                        ? 'Save Changes'
                        : 'Create Task'
                  }}
                </button>
                <button
                  type="button"
                  class="btn-secondary"
                  (click)="cancelCreateForm()"
                >
                  Cancel
                </button>
              </div>
            </form>
          }

          <div class="search-row">
            <input
              type="text"
              class="search-input"
              placeholder="Search tasks..."
              [ngModel]="searchQuery()"
              (ngModelChange)="searchQuery.set($event)"
            />
          </div>

          <div class="filter-row">
            <div class="filter-pills">
              <button
                type="button"
                class="pill"
                [class.pill-active]="statusFilter() === 'All'"
                (click)="statusFilter.set('All')"
              >
                All
              </button>
              <button
                type="button"
                class="pill"
                [class.pill-active]="statusFilter() === 'Pending'"
                (click)="statusFilter.set('Pending')"
              >
                Pending
              </button>
              <button
                type="button"
                class="pill"
                [class.pill-active]="statusFilter() === 'Done'"
                (click)="statusFilter.set('Done')"
              >
                Done
              </button>
            </div>

            <select
              class="priority-select"
              aria-label="Filter by priority"
              [ngModel]="priorityFilter()"
              (ngModelChange)="priorityFilter.set($event)"
            >
              <option value="All">All Priorities</option>
              <option value="Low">Low</option>
              <option value="Medium">Medium</option>
              <option value="High">High</option>
            </select>
          </div>

          @if (filteredTasks().length === 0) {
            <div class="empty-state">
              No tasks found. Create a new task to get started.
            </div>
          } @else {
            <div class="table-wrap">
              <table class="task-table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Task</th>
                    <th>Priority</th>
                    <th>Status</th>
                    <th>Due</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  @for (task of filteredTasks(); track task.id) {
                    <tr>
                      <td class="col-id">#{{ task.id }}</td>
                      <td class="col-task">
                        <div class="task-title">{{ task.title }}</div>
                        @if (task.description) {
                          <div class="task-desc">{{ task.description }}</div>
                        }
                      </td>
                      <td>
                        <span
                          class="priority-text"
                          [class.prio-high]="task.priority === 'High'"
                          [class.prio-medium]="task.priority === 'Medium'"
                          [class.prio-low]="task.priority === 'Low'"
                        >
                          {{ task.priority }}
                        </span>
                      </td>
                      <td>{{ task.status }}</td>
                      <td class="col-due">{{ task.dueDate || '—' }}</td>
                      <td class="col-actions">
                        <button
                          type="button"
                          class="btn-mark-done"
                          [disabled]="task.status === 'Done'"
                          (click)="onMarkDone(task)"
                        >
                          Mark Done
                        </button>
                        <button
                          type="button"
                          class="btn-edit"
                          (click)="onStartEdit(task)"
                        >
                          Edit
                        </button>
                      </td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          }
        </section>
      </main>
    </div>
  `,
  styles: [`
    :host {
      display: block;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      color: #111827;
    }

    .shell {
      min-height: 100vh;
      background: #f5f6f8;
    }

    .topbar {
      background: #ffffff;
      border-bottom: 1px solid #e5e7eb;
    }

    .topbar-inner {
      max-width: 1160px;
      margin: 0 auto;
      padding: 0 24px;
      height: 56px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
    }

    .nav-left {
      display: flex;
      align-items: center;
      gap: 22px;
    }

    .brand {
      font-size: 16px;
      font-weight: 700;
      color: #111827;
      text-decoration: none;
      letter-spacing: -0.01em;
    }

    .nav-link {
      position: relative;
      font-size: 13.5px;
      font-weight: 500;
      color: #6b7280;
      text-decoration: none;
      padding: 18px 0;
    }

    .nav-link:hover,
    .nav-link.active {
      color: #2563eb;
    }

    .nav-link.active::after {
      content: '';
      position: absolute;
      left: 0;
      right: 0;
      bottom: 0;
      height: 2px;
      background: #2563eb;
      border-radius: 2px 2px 0 0;
    }

    .nav-right {
      display: flex;
      align-items: center;
      gap: 14px;
    }

    .user-meta {
      font-size: 13px;
      color: #4b5563;
      white-space: nowrap;
    }

    .btn-logout {
      height: 34px;
      padding: 0 14px;
      font-size: 13px;
      font-weight: 500;
      color: #111827;
      background: #f3f4f6;
      border: 1px solid #e5e7eb;
      border-radius: 6px;
      cursor: pointer;
    }

    .btn-logout:hover {
      background: #e5e7eb;
    }

    .container {
      max-width: 960px;
      margin: 0 auto;
      padding: 36px 20px 48px;
    }

    .card {
      background: #ffffff;
      border: 1px solid #e5e7eb;
      border-radius: 12px;
      padding: 28px 32px;
      box-shadow: 0 2px 8px rgba(15, 23, 42, 0.03);
    }

    .card-top {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 16px;
      flex-wrap: wrap;
      margin-bottom: 18px;
    }

    h1 {
      margin: 0 0 6px;
      font-size: 22px;
      font-weight: 700;
      letter-spacing: -0.02em;
      color: #111827;
    }

    .stats {
      margin: 0;
      font-size: 13px;
      color: #6b7280;
    }

    .top-actions {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
    }

    .btn-primary {
      height: 36px;
      padding: 0 14px;
      font-size: 13px;
      font-weight: 500;
      color: #ffffff;
      background: #4f46e5;
      border: none;
      border-radius: 6px;
      cursor: pointer;
    }

    .btn-primary:hover:not(:disabled) {
      background: #4338ca;
    }

    .btn-primary:disabled {
      opacity: 0.6;
      cursor: not-allowed;
    }

    .btn-secondary {
      height: 36px;
      padding: 0 14px;
      font-size: 13px;
      font-weight: 500;
      color: #1f2937;
      background: #e5e7eb;
      border: none;
      border-radius: 6px;
      cursor: pointer;
    }

    .btn-secondary:hover:not(:disabled) {
      background: #d1d5db;
    }

    .btn-secondary:disabled {
      opacity: 0.6;
      cursor: not-allowed;
    }

    .alert-success {
      margin-bottom: 16px;
      padding: 12px 14px;
      border-radius: 8px;
      background: #dcfce7;
      border: 1px solid #bbf7d0;
      color: #166534;
      font-size: 13px;
      font-weight: 500;
    }

    .alert-error {
      margin-bottom: 16px;
      padding: 12px 14px;
      border-radius: 8px;
      background: #fef2f2;
      border: 1px solid #fecaca;
      color: #991b1b;
      font-size: 13px;
    }

    .create-panel {
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 10px;
      padding: 18px 20px;
      margin-bottom: 18px;
    }

    .panel-title {
      font-size: 13.5px;
      font-weight: 700;
      color: #111827;
      margin-bottom: 14px;
    }

    .form-grid {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 14px;
    }

    @media (max-width: 720px) {
      .form-grid {
        grid-template-columns: 1fr;
      }
    }

    .field {
      display: flex;
      flex-direction: column;
      gap: 6px;
    }

    .description-field {
      margin-top: 14px;
    }

    label {
      font-size: 12.5px;
      font-weight: 600;
      color: #374151;
    }

    input[type="text"],
    input[type="date"],
    select,
    textarea {
      width: 100%;
      padding: 8px 12px;
      font-size: 13.5px;
      font-family: inherit;
      color: #111827;
      background: #ffffff;
      border: 1px solid #d1d5db;
      border-radius: 8px;
      outline: none;
      box-sizing: border-box;
    }

    input[type="text"],
    input[type="date"],
    select {
      height: 38px;
    }

    textarea {
      resize: vertical;
      min-height: 76px;
    }

    input:focus,
    select:focus,
    textarea:focus {
      border-color: #4f46e5;
    }

    .panel-actions {
      margin-top: 16px;
      display: flex;
      align-items: center;
      gap: 8px;
    }

    .search-row {
      margin-bottom: 14px;
    }

    .search-input {
      width: 100%;
      height: 38px;
      padding: 0 12px;
      font-size: 13.5px;
      color: #111827;
      background: #ffffff;
      border: 1px solid #d1d5db;
      border-radius: 8px;
      outline: none;
      box-sizing: border-box;
    }

    .search-input:focus {
      border-color: #4f46e5;
    }

    .filter-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      flex-wrap: wrap;
      margin-bottom: 20px;
    }

    .filter-pills {
      display: flex;
      align-items: center;
      gap: 8px;
    }

    .pill {
      height: 32px;
      padding: 0 14px;
      font-size: 12.5px;
      font-weight: 500;
      color: #374151;
      background: #ffffff;
      border: 1px solid #d1d5db;
      border-radius: 6px;
      cursor: pointer;
    }

    .pill-active {
      color: #ffffff;
      background: #4f46e5;
      border-color: #4f46e5;
    }

    .priority-select {
      width: auto;
      min-width: 130px;
      height: 34px;
    }

    .empty-state {
      padding: 36px 16px;
      text-align: center;
      font-size: 13.5px;
      color: #6b7280;
    }

    .table-wrap {
      overflow-x: auto;
    }

    .task-table {
      width: 100%;
      border-collapse: collapse;
      font-size: 13px;
    }

    .task-table th {
      text-align: left;
      font-size: 12px;
      font-weight: 600;
      color: #6b7280;
      padding: 10px 12px;
      border-bottom: 1px solid #e5e7eb;
    }

    .task-table td {
      padding: 14px 12px;
      border-bottom: 1px solid #f1f5f9;
      vertical-align: middle;
      color: #374151;
    }

    .col-id {
      color: #6b7280;
      white-space: nowrap;
    }

    .task-title {
      font-weight: 600;
      color: #111827;
    }

    .task-desc {
      margin-top: 2px;
      font-size: 12.5px;
      color: #6b7280;
    }

    .priority-text {
      font-weight: 500;
    }

    .prio-high {
      color: #dc2626;
    }

    .prio-medium {
      color: #d97706;
    }

    .prio-low {
      color: #059669;
    }

    .col-due {
      color: #6b7280;
      white-space: nowrap;
    }

    .col-actions {
      white-space: nowrap;
      display: flex;
      align-items: center;
      gap: 6px;
    }

    .btn-mark-done {
      height: 30px;
      padding: 0 12px;
      font-size: 12px;
      font-weight: 500;
      color: #ffffff;
      background: #4f46e5;
      border: none;
      border-radius: 6px;
      cursor: pointer;
    }

    .btn-mark-done:hover:not(:disabled) {
      background: #4338ca;
    }

    .btn-mark-done:disabled {
      opacity: 0.45;
      cursor: not-allowed;
    }

    .btn-edit {
      height: 30px;
      padding: 0 11px;
      font-size: 12px;
      font-weight: 500;
      color: #1f2937;
      background: #f3f4f6;
      border: 1px solid #e5e7eb;
      border-radius: 6px;
      cursor: pointer;
    }

    .btn-edit:hover {
      background: #e5e7eb;
    }
  `],
})
export class TasksComponent implements OnInit {
  auth = inject(AuthService);
  private http = inject(HttpClient);
  private fb = inject(FormBuilder);

  private readonly TASKS_API = `${environment.apiUrl}/tasks`;

  tasks = signal<TaskItem[]>([]);
  showCreateForm = signal(false);
  editingTaskId = signal<string | number | null>(null);
  searchQuery = signal('');
  statusFilter = signal<'All' | 'Pending' | 'Done'>('All');
  priorityFilter = signal<'All' | 'Low' | 'Medium' | 'High'>('All');
  loading = signal(false);
  saving = signal(false);
  summarizing = signal(false);
  formError = signal('');
  successMessage = signal('');

  taskForm = this.fb.nonNullable.group({
    title: ['', [Validators.required, Validators.minLength(1)]],
    priority: ['Medium' as 'Low' | 'Medium' | 'High', Validators.required],
    dueDate: [''],
    description: [''],
  });

  private rawUser = computed(() => (this.auth.currentUser() ?? {}) as Record<string, unknown>);

  displayName = computed(() => {
    const u = this.rawUser();
    const email = String(u['email'] || '');
    return String(u['name'] || u['username'] || email.split('@')[0] || 'User');
  });

  displayRole = computed(() => {
    const u = this.rawUser();
    return String(u['role'] || 'User');
  });

  totalCount = computed(() => this.tasks().length);
  pendingCount = computed(() => this.tasks().filter((t) => t.status === 'Pending').length);
  doneCount = computed(() => this.tasks().filter((t) => t.status === 'Done').length);
  disabledCount = computed(() => this.tasks().filter((t) => t.status === 'Disabled').length);

  filteredTasks = computed(() => {
    const query = this.searchQuery().trim().toLowerCase();
    const status = this.statusFilter();
    const priority = this.priorityFilter();

    return this.tasks().filter((task) => {
      const matchesQuery =
        !query ||
        task.title.toLowerCase().includes(query) ||
        (task.description ?? '').toLowerCase().includes(query);
      const matchesStatus = status === 'All' || task.status === status;
      const matchesPriority = priority === 'All' || task.priority === priority;
      return matchesQuery && matchesStatus && matchesPriority;
    });
  });

  ngOnInit() {
    this.onRefresh();
  }

  private normalizeTask(raw: any): TaskItem {
    const p = String(raw?.priority ?? 'Medium');
    const priority: 'Low' | 'Medium' | 'High' =
      p.toLowerCase() === 'high' ? 'High' : p.toLowerCase() === 'low' ? 'Low' : 'Medium';

    const s = String(raw?.status ?? 'Pending');
    const status: 'Pending' | 'Done' | 'Disabled' =
      s.toLowerCase() === 'done' || s.toLowerCase() === 'completed'
        ? 'Done'
        : s.toLowerCase() === 'disabled'
          ? 'Disabled'
          : 'Pending';

    return {
      id: raw?.id ?? raw?._id ?? Date.now(),
      title: String(raw?.title ?? ''),
      description: raw?.description ?? null,
      priority,
      dueDate: raw?.dueDate ?? raw?.due_date ?? null,
      status,
    };
  }

  toggleCreateForm() {
    this.formError.set('');
    this.successMessage.set('');
    if (this.showCreateForm() && this.editingTaskId() === null) {
      this.cancelCreateForm();
      return;
    }
    this.editingTaskId.set(null);
    this.taskForm.reset({
      title: '',
      priority: 'Medium',
      dueDate: '',
      description: '',
    });
    this.showCreateForm.set(true);
  }

  onStartEdit(task: TaskItem) {
    this.formError.set('');
    this.successMessage.set('');
    this.editingTaskId.set(task.id);
    this.taskForm.reset({
      title: task.title,
      priority: task.priority,
      dueDate: task.dueDate ? String(task.dueDate).slice(0, 10) : '',
      description: task.description ?? '',
    });
    this.showCreateForm.set(true);
  }

  cancelCreateForm() {
    this.formError.set('');
    this.editingTaskId.set(null);
    this.taskForm.reset({
      title: '',
      priority: 'Medium',
      dueDate: '',
      description: '',
    });
    this.showCreateForm.set(false);
  }

  onSaveTask() {
    this.formError.set('');
    this.successMessage.set('');
    const raw = this.taskForm.getRawValue();
    const title = raw.title.trim();

    if (!title) {
      this.taskForm.markAllAsTouched();
      this.formError.set('Please enter a task title.');
      return;
    }

    const payload = {
      title,
      priority: raw.priority,
      dueDate: raw.dueDate ? raw.dueDate : null,
      description: raw.description.trim() ? raw.description.trim() : null,
    };

    const editId = this.editingTaskId();
    this.saving.set(true);

    if (editId !== null) {
      this.http.patch<any>(`${this.TASKS_API}/${editId}`, payload).subscribe({
        next: (res) => {
          const updated = this.normalizeTask({ ...(res?.data ?? res), id: editId });
          this.tasks.update((list) => list.map((t) => (t.id === editId ? updated : t)));
          this.saving.set(false);
          this.cancelCreateForm();
          this.successMessage.set('Task updated successfully.');
        },
        error: (err) => {
          this.saving.set(false);
          this.formError.set(
            err?.error?.message || err?.message || 'Could not update task on server.'
          );
        },
      });
      return;
    }

    this.http.post<any>(this.TASKS_API, payload).subscribe({
      next: (res) => {
        const created = this.normalizeTask(res?.data ?? res);
        this.tasks.update((list) => [created, ...list]);
        this.saving.set(false);
        this.cancelCreateForm();
        this.successMessage.set('Task created successfully.');
      },
      error: (err) => {
        this.saving.set(false);
        this.formError.set(
          err?.error?.message ||
            (err?.status ? `Request failed (${err.status}). Check /api/tasks.` : 'Could not create task on server. Check /api/tasks.')
        );
      },
    });
  }

  onMarkDone(task: TaskItem) {
    this.formError.set('');
    this.successMessage.set('');

    this.http.patch<any>(`${this.TASKS_API}/${task.id}`, { status: 'Done' }).subscribe({
      next: (res) => {
        const updated = this.normalizeTask({ ...(res?.data ?? res), id: task.id, status: 'Done' });
        this.tasks.update((list) => list.map((t) => (t.id === task.id ? updated : t)));
        this.successMessage.set('Task marked as done.');
      },
      error: (err) => {
        this.formError.set(err?.error?.message || 'Could not update task status.');
      },
    });
  }

  onSummarize() {
    this.summarizing.set(true);
    setTimeout(() => this.summarizing.set(false), 300);
  }

  onRefresh() {
    this.loading.set(true);
    this.formError.set('');

    this.http.get<any>(this.TASKS_API).subscribe({
      next: (res) => {
        const rawList = Array.isArray(res)
          ? res
          : Array.isArray(res?.data)
            ? res.data
            : Array.isArray(res?.tasks)
              ? res.tasks
              : [];
        this.tasks.set(rawList.map((item: any) => this.normalizeTask(item)));
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
      },
    });
  }
}