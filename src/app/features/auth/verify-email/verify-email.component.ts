import { Component, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-verify-email',
  standalone: true,
  imports: [RouterLink],
  template: `
    <div class="page">
      <div class="card center">
        @if (verified()) {
          <div class="badge">✓</div>
          <h1>Account ready</h1>
          <p>Your account is ready. You can sign in now.</p>
          <a routerLink="/login" class="btn-link">Go to login</a>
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
  `],
})
export class VerifyEmailComponent implements OnInit {
  verified = signal(false);

  ngOnInit() {
    this.verified.set(true);
  }
}