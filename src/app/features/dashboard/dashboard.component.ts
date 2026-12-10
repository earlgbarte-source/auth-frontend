import { Component, computed, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [RouterLink, RouterLinkActive, DatePipe],
  template: `
    <div class="shell">
      <header class="topbar">
        <div class="topbar-inner">
          <nav class="nav-left">
            <a routerLink="/dashboard" class="brand">Dashboard</a>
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
            @if (isAdmin()) {
              <a
                routerLink="/users"
                routerLinkActive="active"
                class="nav-link"
              >
                User Management
              </a>
            }
          </nav>

          <div class="nav-right">
            <span class="user-meta">
              {{ displayName() }} · <strong>{{ displayRole() }}</strong>
            </span>
            <button type="button" class="btn-logout" (click)="onLogout()">
              Logout
            </button>
          </div>
        </div>
      </header>

      <main class="container">
        <section class="card">
          <h1>Welcome to Your Dashboard</h1>

          <div class="details">
            <p>
              You are logged in as <strong>{{ displayEmail() }}</strong>
            </p>
            <p>Role: <strong>{{ displayRole() }}</strong></p>
            @if (displayAge() !== null && displayAge() !== undefined) {
              <p>Age: {{ displayAge() }}</p>
            }
            <p>
              Account created:
              @if (createdDate()) {
                {{ createdDate() | date: 'MMM d, y, h:mm:ss a' }}
              } @else {
                —
              }
            </p>
          </div>

          <div class="actions">
            <a routerLink="/tasks" class="btn-primary">Open Tasks</a>
            @if (isAdmin()) {
              <a routerLink="/users" class="btn-primary">User Management</a>
            }
            <button
              type="button"
              class="btn-secondary"
              [disabled]="verifying()"
              (click)="onVerifySession()"
            >
              {{ verifying() ? 'Verifying...' : 'Verify Session (/api/auth/me)' }}
            </button>
          </div>

          @if (sessionMessage()) {
            <p class="session-status" [class.session-error]="sessionError()">
              {{ sessionMessage() }}
            </p>
          }
        </section>

        <section class="card">
          <h2>Your Authentication Status</h2>
          <ul class="status-list">
            <li>✓ JWT Token stored in reactive Signal memory</li>
            <li>✓ Email verified</li>
            <li>✓ Protected routes enforced by Auth & Admin Guards</li>
            <li>✓ Automatic Bearer token attachment via Interceptor</li>
          </ul>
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
      gap: 20px;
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
      max-width: 780px;
      margin: 0 auto;
      padding: 36px 20px 48px;
      display: flex;
      flex-direction: column;
      gap: 24px;
    }

    .card {
      background: #ffffff;
      border: 1px solid #e5e7eb;
      border-radius: 12px;
      padding: 28px 32px;
      box-shadow: 0 2px 8px rgba(15, 23, 42, 0.03);
    }

    h1 {
      margin: 0 0 16px;
      font-size: 22px;
      font-weight: 700;
      letter-spacing: -0.02em;
      color: #111827;
    }

    h2 {
      margin: 0 0 16px;
      font-size: 16px;
      font-weight: 700;
      color: #111827;
    }

    .details p {
      margin: 0 0 8px;
      font-size: 13.5px;
      color: #374151;
    }

    .details p:last-child {
      margin-bottom: 0;
    }

    .actions {
      margin-top: 20px;
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 10px;
    }

    .btn-primary {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      height: 36px;
      padding: 0 16px;
      font-size: 13px;
      font-weight: 500;
      color: #ffffff;
      background: #4f46e5;
      border: none;
      border-radius: 6px;
      text-decoration: none;
      cursor: pointer;
    }

    .btn-primary:hover {
      background: #4338ca;
    }

    .btn-secondary {
      display: inline-flex;
      align-items: center;
      justify-content: center;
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

    .session-status {
      margin: 12px 0 0;
      font-size: 12.5px;
      color: #047857;
    }

    .session-error {
      color: #b91c1c;
    }

    .status-list {
      list-style: none;
      margin: 0;
      padding: 0;
      display: flex;
      flex-direction: column;
      gap: 10px;
      font-size: 13.5px;
      color: #374151;
    }
  `],
})
export class DashboardComponent {
  private auth = inject(AuthService);
  private router = inject(Router);

  verifying = signal(false);
  sessionMessage = signal('');
  sessionError = signal(false);

  private rawUser = computed(() => (this.auth.currentUser() ?? {}) as Record<string, unknown>);

  displayName = computed(() => {
    const u = this.rawUser();
    return String(u['name'] || u['username'] || this.displayEmail().split('@')[0] || 'User');
  });

  displayEmail = computed(() => {
    const u = this.rawUser();
    return String(u['email'] || '');
  });

  displayRole = computed(() => {
    const u = this.rawUser();
    return String(u['role'] || 'User');
  });

  isAdmin = computed(() => this.displayRole().toLowerCase() === 'admin');

  displayAge = computed(() => {
    const u = this.rawUser();
    const age = u['age'];
    return age === null || age === undefined || age === '' ? null : Number(age);
  });

  createdDate = computed(() => {
    const u = this.rawUser();
    const rawDate = u['createdAt'] || u['created_at'] || null;
    if (!rawDate) return null;
    const parsed = new Date(String(rawDate));
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  });

  private getErrorMessage(err: unknown, fallback: string): string {
    if (typeof err === 'object' && err !== null && 'error' in err) {
      const apiErr = (err as { error?: { message?: unknown } }).error;
      if (apiErr && typeof apiErr.message === 'string' && apiErr.message.trim()) {
        return apiErr.message;
      }
    }
    return fallback;
  }

  onVerifySession() {
    this.verifying.set(true);
    this.sessionMessage.set('');
    this.sessionError.set(false);

    this.auth.verifySession().subscribe({
      next: () => {
        this.verifying.set(false);
        this.sessionMessage.set('Session verified via /api/auth/me.');
      },
      error: (err: unknown) => {
        this.verifying.set(false);
        this.sessionError.set(true);
        this.sessionMessage.set(this.getErrorMessage(err, 'Could not verify session.'));
      },
    });
  }

  onLogout() {
    this.auth.logout();
    this.router.navigate(['/login']);
  }
}