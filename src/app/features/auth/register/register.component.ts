import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';

interface RegisterResponse {
  message?: string;
  role?: string;
  verificationToken?: string;
  verificationCode?: string;
  token?: string;
  data?: {
    verificationToken?: string;
    verificationCode?: string;
    role?: string;
    message?: string;
  };
}

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <div class="page">
      <div class="card">
        <div class="header">
          <h1>Create account</h1>
          <p>Enter your details below to get started.</p>
        </div>

        @if (error()) {
          <div class="alert alert-error">{{ error() }}</div>
        }

        @if (registered()) {
          <div class="alert alert-success">
            <div class="alert-title">Account created</div>
            <p class="alert-copy">{{ successMessage() }}</p>

            <div class="sim-box">
              <span class="sim-label">Simulated verification email</span>
              <button
                type="button"
                class="btn btn-primary"
                (click)="goToVerifyEmail()"
              >
                Verify Email Now
              </button>
            </div>

            <a routerLink="/login" class="subtle-link">Go to login</a>
          </div>
        } @else {
          <form [formGroup]="form" (ngSubmit)="onSubmit()" class="form">
            <div class="field">
              <label for="name">Full name</label>
              <input
                id="name"
                type="text"
                formControlName="name"
                placeholder="John Doe"
              />
            </div>

            <div class="field">
              <label for="email">Email</label>
              <input
                id="email"
                type="email"
                formControlName="email"
                placeholder="you@example.com"
              />
            </div>

            <div class="field">
              <label for="age">Age <span class="optional">(optional)</span></label>
              <input
                id="age"
                type="number"
                formControlName="age"
                placeholder="21"
              />
            </div>

            <div class="field">
              <label for="password">Password</label>
              <input
                id="password"
                type="password"
                formControlName="password"
                placeholder="At least 8 characters"
              />
            </div>

            <div class="field">
              <label for="confirmPassword">Confirm password</label>
              <input
                id="confirmPassword"
                type="password"
                formControlName="confirmPassword"
                placeholder="Re-enter password"
              />
            </div>

            <button
              type="submit"
              class="btn btn-primary"
              [disabled]="loading()"
            >
              {{ loading() ? 'Creating account...' : 'Create account' }}
            </button>
          </form>
        }

        <div class="footer">
          Already have an account? <a routerLink="/login">Sign in</a>
        </div>
      </div>
    </div>
  `,
  styles: [`
    :host {
      display: block;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      color: #111827;
    }

    .page {
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 24px 16px;
      background: #fafafa;
      box-sizing: border-box;
    }

    .card {
      width: 100%;
      max-width: 400px;
      background: #ffffff;
      border: 1px solid #e5e7eb;
      border-radius: 12px;
      padding: 28px 24px;
      box-sizing: border-box;
    }

    .header {
      margin-bottom: 20px;
    }

    h1 {
      margin: 0 0 6px;
      font-size: 20px;
      font-weight: 600;
      letter-spacing: -0.02em;
      color: #111827;
    }

    .header p {
      margin: 0;
      font-size: 13.5px;
      color: #6b7280;
    }

    .form {
      display: flex;
      flex-direction: column;
      gap: 14px;
    }

    .field {
      display: flex;
      flex-direction: column;
      gap: 6px;
    }

    label {
      font-size: 13px;
      font-weight: 500;
      color: #374151;
    }

    .optional {
      font-weight: 400;
      color: #9ca3af;
    }

    input {
      height: 40px;
      padding: 0 12px;
      font-size: 14px;
      color: #111827;
      background: #ffffff;
      border: 1px solid #d1d5db;
      border-radius: 8px;
      outline: none;
      transition: border-color 0.15s ease, box-shadow 0.15s ease;
      box-sizing: border-box;
    }

    input::placeholder {
      color: #9ca3af;
    }

    input:focus {
      border-color: #111827;
      box-shadow: 0 0 0 3px rgba(17, 24, 39, 0.06);
    }

    .btn {
      height: 40px;
      padding: 0 16px;
      font-size: 14px;
      font-weight: 500;
      border-radius: 8px;
      border: none;
      cursor: pointer;
      transition: background-color 0.15s ease, opacity 0.15s ease;
      width: 100%;
    }

    .btn-primary {
      margin-top: 4px;
      background: #111827;
      color: #ffffff;
    }

    .btn-primary:hover:not(:disabled) {
      background: #1f2937;
    }

    .btn:disabled {
      opacity: 0.55;
      cursor: not-allowed;
    }

    .alert {
      padding: 12px 14px;
      border-radius: 8px;
      font-size: 13px;
      line-height: 1.45;
      margin-bottom: 16px;
    }

    .alert-error {
      background: #fef2f2;
      border: 1px solid #fecaca;
      color: #991b1b;
    }

    .alert-success {
      background: #f9fafb;
      border: 1px solid #e5e7eb;
      color: #111827;
    }

    .alert-title {
      font-weight: 600;
      margin-bottom: 4px;
    }

    .alert-copy {
      margin: 0 0 12px;
      color: #4b5563;
    }

    .sim-box {
      padding: 12px;
      background: #ffffff;
      border: 1px dashed #d1d5db;
      border-radius: 8px;
      margin-bottom: 10px;
    }

    .sim-label {
      display: block;
      font-size: 11.5px;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      color: #6b7280;
      margin-bottom: 8px;
    }

    .subtle-link {
      display: inline-block;
      font-size: 12.5px;
      color: #4b5563;
      text-decoration: none;
    }

    .subtle-link:hover {
      color: #111827;
      text-decoration: underline;
    }

    .footer {
      margin-top: 20px;
      padding-top: 16px;
      border-top: 1px solid #f3f4f6;
      text-align: center;
      font-size: 13px;
      color: #6b7280;
    }

    .footer a {
      color: #111827;
      font-weight: 500;
      text-decoration: none;
    }

    .footer a:hover {
      text-decoration: underline;
    }
  `],
})
export class RegisterComponent {
  private fb = inject(FormBuilder);
  private auth = inject(AuthService);
  private router = inject(Router);

  loading = signal(false);
  registered = signal(false);
  error = signal('');
  successMessage = signal('');
  private verificationToken = '';

  form = this.fb.group({
    name: ['', [Validators.required, Validators.minLength(2)]],
    email: ['', [Validators.required, Validators.email]],
    age: [null as number | null],
    password: ['', [Validators.required, Validators.minLength(8)]],
    confirmPassword: ['', Validators.required],
  });

  onSubmit() {
    this.error.set('');

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.error.set('Please check all fields (name min 2 chars, valid email, password min 8 chars).');
      return;
    }

    const { name, email, age, password, confirmPassword } = this.form.getRawValue();
    if (password !== confirmPassword) {
      this.error.set('Passwords do not match.');
      return;
    }

    this.loading.set(true);

    const payload: { name: string; email: string; password: string; age?: number } = {
      name: (name ?? '').trim(),
      email: (email ?? '').trim(),
      password: password ?? '',
    };
    if (age !== null && age !== undefined && String(age).trim() !== '') {
      payload.age = Number(age);
    }

    this.auth.register(payload).subscribe({
      next: (res: unknown) => {
        const data = (res ?? {}) as RegisterResponse;
        const nested = data.data ?? {};

        this.verificationToken =
          data.verificationToken ||
          data.verificationCode ||
          data.token ||
          nested.verificationToken ||
          nested.verificationCode ||
          '';

        const role = data.role || nested.role;
        const roleSuffix = role ? ` (${role} role assigned)` : '';

        this.successMessage.set(
          data.message ||
            nested.message ||
            `Registration successful${roleSuffix}. Verify below to activate your account.`
        );
        this.registered.set(true);
        this.loading.set(false);
      },
      error: (err) => {
        console.error('Register error:', err);
        this.error.set(err?.error?.message || err?.message || 'Registration failed');
        this.loading.set(false);
      },
    });
  }

  goToVerifyEmail() {
    this.router.navigate(['/verify-email'], {
      queryParams: this.verificationToken ? { token: this.verificationToken } : {},
    });
  }
}