import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-verify-email',
  standalone: true,
  imports: [RouterLink],
  template: `
    <div class="page">
      <div class="card center">
        @if (verified()) {
          <div class="badge">✓</div>
          <h1>Email verified</h1>
          <p>Your account is ready. You can sign in now.</p>
          <a routerLink="/login" class="btn-link">Go to login</a>
        } @else if (error()) {
          <div class="badge badge-error">!</div>
          <h1>Verification failed</h1>
          <p class="error-copy">{{ error() }}</p>
          <a routerLink="/login" class="subtle-link">Back to sign in</a>
        } @else {
          <h1>Verifying email...</h1>
          <p>Confirming your verification token.</p>
        }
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
      max-width: 380px;
      background: #ffffff;
      border: 1px solid #e5e7eb;
      border-radius: 12px;
      padding: 32px 24px;
      box-sizing: border-box;
    }

    .center {
      text-align: center;
    }

    .badge {
      width: 36px;
      height: 36px;
      margin: 0 auto 14px;
      border-radius: 999px;
      background: #f3f4f6;
      color: #111827;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 16px;
      font-weight: 600;
    }

    .badge-error {
      background: #fef2f2;
      color: #991b1b;
    }

    h1 {
      margin: 0 0 6px;
      font-size: 20px;
      font-weight: 600;
      letter-spacing: -0.02em;
    }

    p {
      margin: 0 0 20px;
      font-size: 13.5px;
      color: #6b7280;
    }

    .error-copy {
      color: #991b1b;
    }

    .btn-link {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 100%;
      height: 40px;
      background: #111827;
      color: #ffffff;
      font-size: 14px;
      font-weight: 500;
      border-radius: 8px;
      text-decoration: none;
      box-sizing: border-box;
    }

    .btn-link:hover {
      background: #1f2937;
    }

    .subtle-link {
      font-size: 13px;
      color: #4b5563;
      text-decoration: none;
    }

    .subtle-link:hover {
      color: #111827;
      text-decoration: underline;
    }
  `],
})
export class VerifyEmailComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private auth = inject(AuthService);

  verified = signal(false);
  error = signal('');

  ngOnInit() {
    const token = this.route.snapshot.queryParamMap.get('token') ?? '';
    if (!token) {
      this.error.set('Missing verification token.');
      return;
    }

    this.auth.verifyEmail(token).subscribe({
      next: () => {
        this.verified.set(true);
      },
      error: (err) => {
        this.error.set(err.error?.message || err.message || 'Invalid or expired verification code');
      },
    });
  }
}