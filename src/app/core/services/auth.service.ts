import { Injectable, signal, computed, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { tap } from 'rxjs';
import { AuthResponse, User } from '../models/auth.models';
import { environment } from '../../../environments/environment';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private http = inject(HttpClient);
  private router = inject(Router);
  private readonly API = `${environment.apiUrl}/auth`;

  private _token = signal<string | null>(null);
  private _currentUser = signal<User | null>(null);

  token = this._token.asReadonly();
  currentUser = this._currentUser.asReadonly();
  isAuthenticated = computed(() => !!this._token() && !!this._currentUser());
 isAdmin = computed(() => {
  const user = this.currentUser() as Record<string, unknown> | null;
  return String(user?.['role'] ?? '').trim().toLowerCase() === 'admin';
});
  login(credentials: { email: string; password: string }) {
    return this.http.post<any>(`${this.API}/login`, credentials).pipe(
      tap((res) => {
        const payload = res?.data ?? res;
        const token = payload?.token ?? payload?.accessToken ?? null;
        const user = payload?.user ?? null;

        if (token) {
          this._token.set(token);
        }
        if (user) {
          this._currentUser.set(user);
        }
      })
    );
  }

  register(payload: { name: string; email: string; password: string; age?: number }) {
    return this.http.post<Record<string, unknown>>(`${this.API}/register`, payload);
  }

  forgotPassword(email: string) {
    return this.http.post<{ message: string }>(`${this.API}/forgot-password`, { email });
  }

  resetPassword(token: string, newPassword: string) {
    return this.http.post<{ message: string }>(`${this.API}/reset-password`, {
      token,
      newPassword,
    });
  }

  verifyEmail(code: string) {
    return this.http.post<{ message: string }>(`${this.API}/verify-email`, {
      token: code,
      code,
    });
  }

  verifySession() {
    return this.http.get<{ user: User }>(`${this.API}/me`).pipe(
      tap((res) => this._currentUser.set(res.user))
    );
  }

  logout() {
    this._token.set(null);
    this._currentUser.set(null);
    this.router.navigate(['/login']);
  }
}