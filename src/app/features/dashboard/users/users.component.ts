import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { DatePipe } from '@angular/common';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { environment } from '../../../../environments/environment';

export interface AdminUserItem {
  id: number | string;
  name: string;
  email: string;
  role: 'Admin' | 'User';
  isVerified: boolean;
  isDisabled: boolean;
  createdAt?: string | null;
}

@Component({
  selector: 'app-users',
  standalone: true,
  imports: [FormsModule, ReactiveFormsModule, RouterLink, RouterLinkActive, DatePipe],
  template: `
    <div class="shell">
      <header class="topbar">
        <div class="topbar-inner">
          <nav class="nav-left">
            <a routerLink="/dashboard" class="brand">User Management</a>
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
            <a
              routerLink="/users"
              routerLinkActive="active"
              class="nav-link"
            >
              User Management
            </a>
          </nav>

          <div class="nav-right">
            <span class="user-meta">
              {{ displayName() }} - {{ displayRole() }}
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
              <h1>Directory & Role Controls</h1>
              <p class="stats">
                {{ totalCount() }} total · {{ adminCount() }} Admin · {{ disabledCount() }} Disabled
              </p>
            </div>

            <div class="top-actions">
              <button
                type="button"
                class="btn-primary"
                (click)="toggleCreateForm()"
              >
                {{ showCreateForm() ? 'Close Form' : 'Add User' }}
              </button>
              <button
                type="button"
                class="btn-secondary"
                [disabled]="loading()"
                (click)="onRefresh()"
              >
                {{ loading() ? 'Refreshing...' : 'Refresh List' }}
              </button>
            </div>
          </div>

          @if (bannerSuccess()) {
            <div class="alert-success">{{ bannerSuccess() }}</div>
          }

          @if (bannerError()) {
            <div class="alert-error">{{ bannerError() }}</div>
          }

          @if (showCreateForm()) {
            <form
              [formGroup]="createForm"
              (ngSubmit)="onCreateUser()"
              class="create-panel"
            >
              <div class="panel-title">Create New User</div>
              <p class="panel-subtitle">
                New users added here are automatically verified and ready to sign in.
              </p>

              <div class="form-grid-4">
                <div class="field">
                  <label for="u-name">Full Name</label>
                  <input
                    id="u-name"
                    type="text"
                    formControlName="name"
                    placeholder="Jane Doe"
                  />
                </div>

                <div class="field">
                  <label for="u-email">Email</label>
                  <input
                    id="u-email"
                    type="email"
                    formControlName="email"
                    placeholder="jane@example.com"
                  />
                </div>

                <div class="field">
                  <label for="u-password">Password</label>
                  <input
                    id="u-password"
                    type="password"
                    formControlName="password"
                    placeholder="Min 8 chars, letter + number"
                  />
                </div>

                <div class="field">
                  <label for="u-role">Role</label>
                  <select id="u-role" formControlName="role">
                    <option value="Admin">Admin</option>
                    <option value="User">User</option>
                  </select>
                </div>
              </div>

              <div class="form-row-age">
                <div class="field field-age">
                  <label for="u-age">Age (optional)</label>
                  <input
                    id="u-age"
                    type="number"
                    formControlName="age"
                    placeholder="24"
                  />
                </div>
              </div>

              <div class="panel-actions">
                <button
                  type="submit"
                  class="btn-primary"
                  [disabled]="saving()"
                >
                  {{ saving() ? 'Creating...' : 'Create User' }}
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

          <div class="toolbar-row">
            <input
              type="text"
              class="search-input"
              placeholder="Search by name or email..."
              [ngModel]="searchQuery()"
              (ngModelChange)="searchQuery.set($event)"
            />

            <div class="filter-pills">
              <button
                type="button"
                class="pill"
                [class.pill-active]="filterTab() === 'All'"
                (click)="filterTab.set('All')"
              >
                All
              </button>
              <button
                type="button"
                class="pill"
                [class.pill-active]="filterTab() === 'Admins'"
                (click)="filterTab.set('Admins')"
              >
                Admins
              </button>
              <button
                type="button"
                class="pill"
                [class.pill-active]="filterTab() === 'Users'"
                (click)="filterTab.set('Users')"
              >
                Users
              </button>
              <button
                type="button"
                class="pill"
                [class.pill-active]="filterTab() === 'Disabled'"
                (click)="filterTab.set('Disabled')"
              >
                Disabled
              </button>
            </div>
          </div>

          <div class="table-wrap">
            <table class="users-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>User</th>
                  <th>Status</th>
                  <th>Role</th>
                  <th>Joined</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                @if (filteredUsers().length === 0) {
                  <tr>
                    <td colspan="6" class="empty-cell">
                      No users match the current filter.
                    </td>
                  </tr>
                } @else {
                  @for (user of filteredUsers(); track user.id) {
                    <tr>
                      <td class="col-id">#{{ user.id }}</td>
                      <td>
                        <div class="u-name">{{ user.name }}</div>
                        <div class="u-email">{{ user.email }}</div>
                      </td>
                      <td>
                        <span class="status-text">
                          {{ user.isVerified ? 'Verified' : 'Unverified' }}
                          ·
                          <span [class.status-disabled]="user.isDisabled">
                            {{ user.isDisabled ? 'Disabled' : 'Active' }}
                          </span>
                        </span>
                      </td>
                      <td>
                        <select
                          class="role-select"
                          aria-label="User role"
                          [ngModel]="user.role"
                          (ngModelChange)="onChangeRole(user, $event)"
                        >
                          <option value="Admin">Admin</option>
                          <option value="User">User</option>
                        </select>
                      </td>
                      <td class="col-joined">
                        @if (user.createdAt) {
                          {{ user.createdAt | date: 'MMM d, y' }}
                        } @else {
                          —
                        }
                      </td>
                      <td class="col-action">
                        @if (isCurrentUser(user)) {
                          <span class="protected-label">Protected</span>
                        } @else {
                          <button
                            type="button"
                            class="btn-action"
                            (click)="onToggleDisabled(user)"
                          >
                            {{ user.isDisabled ? 'Enable' : 'Disable' }}
                          </button>
                        }
                      </td>
                    </tr>
                  }
                }
              </tbody>
            </table>
          </div>
        </section>
      </main>
    </div>
  `,
  styles: [`
    :host {
      display: block;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      color: #e5e7eb;
    }

    .shell {
      min-height: 100vh;
      background: #0d0e12;
    }

    .topbar {
      background: #13151b;
      border-bottom: 1px solid #222631;
    }

    .topbar-inner {
      max-width: 1240px;
      margin: 0 auto;
      padding: 0 24px;
      height: 54px;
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
      font-size: 15px;
      font-weight: 700;
      color: #f9fafb;
      text-decoration: none;
      letter-spacing: -0.01em;
    }

    .nav-link {
      position: relative;
      font-size: 13px;
      font-weight: 500;
      color: #9ca3af;
      text-decoration: none;
      padding: 17px 0;
    }

    .nav-link:hover,
    .nav-link.active {
      color: #6366f1;
    }

    .nav-link.active::after {
      content: '';
      position: absolute;
      left: 0;
      right: 0;
      bottom: 0;
      height: 2px;
      background: #6366f1;
      border-radius: 2px 2px 0 0;
    }

    .nav-right {
      display: flex;
      align-items: center;
      gap: 12px;
    }

    .user-meta {
      font-size: 12.5px;
      color: #9ca3af;
      white-space: nowrap;
    }

    .btn-logout {
      height: 30px;
      padding: 0 12px;
      font-size: 12px;
      font-weight: 500;
      color: #e5e7eb;
      background: #1c1f28;
      border: 1px solid #2c313e;
      border-radius: 6px;
      cursor: pointer;
    }

    .btn-logout:hover {
      background: #252936;
    }

    .container {
      max-width: 1020px;
      margin: 0 auto;
      padding: 36px 20px 56px;
    }

    .card {
      background: #14161d;
      border: 1px solid #232734;
      border-radius: 12px;
      padding: 28px 30px;
    }

    .card-top {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 16px;
      flex-wrap: wrap;
      margin-bottom: 20px;
    }

    h1 {
      margin: 0 0 6px;
      font-size: 20px;
      font-weight: 700;
      color: #f9fafb;
      letter-spacing: -0.015em;
    }

    .stats {
      margin: 0;
      font-size: 12px;
      color: #9ca3af;
    }

    .top-actions {
      display: flex;
      align-items: center;
      gap: 8px;
    }

    .btn-primary {
      height: 34px;
      padding: 0 14px;
      font-size: 12.5px;
      font-weight: 600;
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
      opacity: 0.55;
      cursor: not-allowed;
    }

    .btn-secondary {
      height: 34px;
      padding: 0 14px;
      font-size: 12.5px;
      font-weight: 500;
      color: #e5e7eb;
      background: #1f232e;
      border: 1px solid #2d3240;
      border-radius: 6px;
      cursor: pointer;
    }

    .btn-secondary:hover:not(:disabled) {
      background: #272c3a;
    }

    .btn-secondary:disabled {
      opacity: 0.55;
      cursor: not-allowed;
    }

    .alert-success {
      margin-bottom: 16px;
      padding: 10px 14px;
      border-radius: 8px;
      background: rgba(22, 163, 74, 0.14);
      border: 1px solid rgba(34, 197, 94, 0.35);
      color: #86efac;
      font-size: 12.5px;
    }

    .alert-error {
      margin-bottom: 16px;
      padding: 10px 14px;
      border-radius: 8px;
      background: rgba(220, 38, 38, 0.14);
      border: 1px solid rgba(248, 113, 113, 0.35);
      color: #fca5a5;
      font-size: 12.5px;
    }

    .create-panel {
      background: #181b24;
      border: 1px solid #262b3a;
      border-radius: 10px;
      padding: 18px 20px;
      margin-bottom: 20px;
    }

    .panel-title {
      font-size: 13.5px;
      font-weight: 700;
      color: #f9fafb;
      margin-bottom: 4px;
    }

    .panel-subtitle {
      margin: 0 0 16px;
      font-size: 12px;
      color: #9ca3af;
    }

    .form-grid-4 {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      gap: 14px;
    }

    @media (max-width: 820px) {
      .form-grid-4 {
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }
    }

    @media (max-width: 520px) {
      .form-grid-4 {
        grid-template-columns: 1fr;
      }
    }

    .form-row-age {
      margin-top: 14px;
    }

    .field {
      display: flex;
      flex-direction: column;
      gap: 6px;
    }

    .field-age {
      max-width: 220px;
    }

    label {
      font-size: 12px;
      font-weight: 600;
      color: #d1d5db;
    }

    input,
    select {
      height: 36px;
      padding: 0 11px;
      font-size: 12.5px;
      font-family: inherit;
      color: #f3f4f6;
      background: #12141a;
      border: 1px solid #292e3d;
      border-radius: 6px;
      outline: none;
      box-sizing: border-box;
    }

    input::placeholder {
      color: #6b7280;
    }

    input:focus,
    select:focus {
      border-color: #6366f1;
    }

    .panel-actions {
      margin-top: 16px;
      display: flex;
      align-items: center;
      gap: 8px;
    }

    .toolbar-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 14px;
      flex-wrap: wrap;
      margin-bottom: 18px;
    }

    .search-input {
      width: 280px;
      max-width: 100%;
      height: 34px;
      background: #101218;
      border-color: #242936;
    }

    .filter-pills {
      display: flex;
      align-items: center;
      gap: 6px;
      flex-wrap: wrap;
    }

    .pill {
      height: 28px;
      padding: 0 11px;
      font-size: 11.5px;
      font-weight: 500;
      color: #9ca3af;
      background: #181b23;
      border: 1px solid #252a37;
      border-radius: 6px;
      cursor: pointer;
    }

    .pill-active {
      color: #f9fafb;
      background: #252a38;
      border-color: #373f54;
    }

    .table-wrap {
      overflow-x: auto;
    }

    .users-table {
      width: 100%;
      border-collapse: collapse;
      font-size: 12.5px;
    }

    .users-table th {
      text-align: left;
      font-size: 11.5px;
      font-weight: 600;
      color: #9ca3af;
      padding: 10px 12px;
      border-bottom: 1px solid #222633;
    }

    .users-table td {
      padding: 13px 12px;
      border-bottom: 1px solid #1c202b;
      vertical-align: middle;
      color: #d1d5db;
    }

    .empty-cell {
      text-align: center;
      padding: 36px 12px !important;
      color: #7c8494;
      font-size: 12.5px;
      border-bottom: none !important;
    }

    .col-id {
      color: #9ca3af;
      white-space: nowrap;
    }

    .u-name {
      font-weight: 600;
      color: #f3f4f6;
    }

    .u-email {
      font-size: 11.5px;
      color: #8b92a2;
      margin-top: 2px;
    }

    .status-text {
      font-size: 12px;
      color: #9ca3af;
      white-space: nowrap;
    }

    .status-disabled {
      color: #f87171;
    }

    .role-select {
      height: 28px;
      padding: 0 8px;
      font-size: 12px;
      background: #12151c;
      border-color: #2b3040;
      min-width: 84px;
    }

    .col-joined {
      color: #9ca3af;
      white-space: nowrap;
    }

    .col-action {
      white-space: nowrap;
    }

    .protected-label {
      font-size: 12px;
      color: #6b7280;
    }

    .btn-action {
      height: 28px;
      padding: 0 10px;
      font-size: 11.5px;
      font-weight: 500;
      color: #e5e7eb;
      background: #1e222d;
      border: 1px solid #2f3546;
      border-radius: 5px;
      cursor: pointer;
    }

    .btn-action:hover {
      background: #272c3b;
    }
  `],
})
export class UsersComponent implements OnInit {
  auth = inject(AuthService);
  private http = inject(HttpClient);
  private fb = inject(FormBuilder);

  private readonly USERS_API = `${environment.apiUrl}/users`;

  users = signal<AdminUserItem[]>([]);
  showCreateForm = signal(false);
  searchQuery = signal('');
  filterTab = signal<'All' | 'Admins' | 'Users' | 'Disabled'>('All');
  loading = signal(false);
  saving = signal(false);
  bannerSuccess = signal('');
  bannerError = signal('');

  createForm = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.minLength(2)]],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(8)]],
    role: ['Admin' as 'Admin' | 'User', Validators.required],
    age: [null as number | null],
  });

  private rawCurrentUser = computed(() => (this.auth.currentUser() ?? {}) as Record<string, unknown>);

  displayName = computed(() => {
    const u = this.rawCurrentUser();
    const email = String(u['email'] || '');
    return String(u['name'] || u['username'] || email.split('@')[0] || 'Admin');
  });

  displayRole = computed(() => {
    const u = this.rawCurrentUser();
    return String(u['role'] || 'Admin');
  });

  totalCount = computed(() => this.users().length);
  adminCount = computed(() => this.users().filter((u) => u.role === 'Admin').length);
  disabledCount = computed(() => this.users().filter((u) => u.isDisabled).length);

  filteredUsers = computed(() => {
    const q = this.searchQuery().trim().toLowerCase();
    const tab = this.filterTab();

    return this.users().filter((u) => {
      const matchesQuery =
        !q ||
        u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q);

      const matchesTab =
        tab === 'All' ||
        (tab === 'Admins' && u.role === 'Admin') ||
        (tab === 'Users' && u.role === 'User') ||
        (tab === 'Disabled' && u.isDisabled);

      return matchesQuery && matchesTab;
    });
  });

  ngOnInit() {
    this.onRefresh();
  }

  isCurrentUser(user: AdminUserItem): boolean {
    const curr = this.rawCurrentUser();
    if (curr['id'] !== undefined && String(curr['id']) === String(user.id)) return true;
    if (curr['email'] && String(curr['email']).toLowerCase() === user.email.toLowerCase()) return true;
    return false;
  }

  private extractErrorMessage(err: unknown, fallback: string): string {
    if (typeof err === 'object' && err !== null) {
      const record = err as { error?: { message?: unknown }; status?: unknown };
      if (record.error && typeof record.error.message === 'string' && record.error.message.trim()) {
        return record.error.message;
      }
      if (typeof record.status === 'number') {
        return `${fallback} (${record.status}). Check /api/users.`;
      }
    }
    return fallback;
  }

  private normalizeUser(raw: unknown): AdminUserItem {
    const data = (typeof raw === 'object' && raw !== null ? raw : {}) as Record<string, unknown>;
    const roleRaw = String(data['role'] ?? 'User');
    const role: 'Admin' | 'User' = roleRaw.toLowerCase() === 'admin' ? 'Admin' : 'User';

    const verifiedVal = Boolean(
      data['isVerified'] || data['emailVerified'] || data['is_verified'] || data['verified'] || false
    );

    const disabledVal = Boolean(
      data['isDisabled'] ||
        data['is_disabled'] ||
        data['disabled'] ||
        data['status'] === 'Disabled' ||
        data['isActive'] === false ||
        false
    );

    const email = String(data['email'] || '');
    const fallbackName = email ? email.split('@')[0] : 'User';
    const rawId = data['id'] ?? data['_id'] ?? Date.now();
    const id: number | string =
      typeof rawId === 'number' || typeof rawId === 'string' ? rawId : String(Date.now());

    const rawCreated = data['createdAt'] ?? data['created_at'] ?? null;
    const createdAt = typeof rawCreated === 'string' ? rawCreated : null;

    return {
      id,
      name: String(data['name'] || data['fullName'] || fallbackName),
      email,
      role,
      isVerified: verifiedVal,
      isDisabled: disabledVal,
      createdAt,
    };
  }

  toggleCreateForm() {
    this.bannerError.set('');
    this.bannerSuccess.set('');
    this.showCreateForm.update((open) => !open);
  }

  cancelCreateForm() {
    this.bannerError.set('');
    this.createForm.reset({
      name: '',
      email: '',
      password: '',
      role: 'Admin',
      age: null,
    });
    this.showCreateForm.set(false);
  }

  onCreateUser() {
    this.bannerError.set('');
    this.bannerSuccess.set('');

    if (this.createForm.invalid) {
      this.createForm.markAllAsTouched();
      this.bannerError.set('Please fill out Name, Email, and Password (min 8 chars).');
      return;
    }

    const raw = this.createForm.getRawValue();
    const payload: Record<string, unknown> = {
      name: raw.name.trim(),
      email: raw.email.trim(),
      password: raw.password,
      role: raw.role,
      isVerified: true,
    };

    if (raw.age !== null && raw.age !== undefined && String(raw.age).trim() !== '') {
      payload['age'] = Number(raw.age);
    }

    this.saving.set(true);

    this.http.post<unknown>(this.USERS_API, payload).subscribe({
      next: (res: unknown) => {
        const resObj = (typeof res === 'object' && res !== null ? res : {}) as Record<string, unknown>;
        const rawUser = (
          typeof resObj['data'] === 'object' && resObj['data'] !== null ? resObj['data'] : resObj
        ) as Record<string, unknown>;

        const created = this.normalizeUser({
          ...rawUser,
          name: rawUser['name'] ?? payload['name'],
          email: rawUser['email'] ?? payload['email'],
          role: rawUser['role'] ?? payload['role'],
          isVerified: rawUser['isVerified'] ?? true,
        });

        this.users.update((list) => [created, ...list]);
        this.saving.set(false);
        this.cancelCreateForm();
        this.bannerSuccess.set('User created successfully.');
      },
      error: (err: unknown) => {
        this.saving.set(false);
        this.bannerError.set(this.extractErrorMessage(err, 'Could not create user'));
      },
    });
  }

  onChangeRole(user: AdminUserItem, nextRole: 'Admin' | 'User') {
    this.bannerError.set('');
    this.bannerSuccess.set('');

    this.http.patch<unknown>(`${this.USERS_API}/${user.id}`, { role: nextRole }).subscribe({
      next: () => {
        this.users.update((list) =>
          list.map((u) => (u.id === user.id ? { ...u, role: nextRole } : u))
        );
        this.bannerSuccess.set(`Updated ${user.name}'s role to ${nextRole}.`);
      },
      error: (err: unknown) => {
        this.bannerError.set(this.extractErrorMessage(err, 'Could not update role'));
      },
    });
  }

  onToggleDisabled(user: AdminUserItem) {
    this.bannerError.set('');
    this.bannerSuccess.set('');
    const nextDisabled = !user.isDisabled;

    this.http
      .patch<unknown>(`${this.USERS_API}/${user.id}`, {
        isDisabled: nextDisabled,
        isActive: !nextDisabled,
      })
      .subscribe({
        next: () => {
          this.users.update((list) =>
            list.map((u) => (u.id === user.id ? { ...u, isDisabled: nextDisabled } : u))
          );
          this.bannerSuccess.set(
            nextDisabled ? `Disabled ${user.name}.` : `Enabled ${user.name}.`
          );
        },
        error: (err: unknown) => {
          this.bannerError.set(this.extractErrorMessage(err, 'Could not update user status'));
        },
      });
  }

  onRefresh() {
    this.loading.set(true);
    this.bannerError.set('');

    this.http.get<unknown>(this.USERS_API).subscribe({
      next: (res: unknown) => {
        const resObj = (typeof res === 'object' && res !== null ? res : {}) as Record<string, unknown>;
        const nestedData = (
          typeof resObj['data'] === 'object' && resObj['data'] !== null ? resObj['data'] : {}
        ) as Record<string, unknown>;

        const list = Array.isArray(res)
          ? res
          : Array.isArray(resObj['data'])
            ? resObj['data']
            : Array.isArray(resObj['users'])
              ? resObj['users']
              : Array.isArray(nestedData['users'])
                ? nestedData['users']
                : Array.isArray(nestedData['items'])
                  ? nestedData['items']
                  : [];

        this.users.set(list.map((item: unknown) => this.normalizeUser(item)));
        this.loading.set(false);
      },
      error: (err: unknown) => {
        this.loading.set(false);
        this.bannerError.set(this.extractErrorMessage(err, 'Could not load users'));
      },
    });
  }
}