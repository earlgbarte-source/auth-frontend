import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-forgot-password',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './forgot-password.component.html',
})
export class ForgotPasswordComponent {
  private fb = inject(FormBuilder);
  private auth = inject(AuthService);

  loading = signal(false);
  message = signal('');
  error = signal('');

  form = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
  });

  onSubmit() {
    if (this.form.invalid) return;
    this.loading.set(true);
    this.error.set('');
    this.message.set('');

    this.auth.forgotPassword(this.form.controls.email.value).subscribe({
      next: (res) => {
        this.message.set(res.message || 'Password reset link sent to your email.');
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(err.error?.message || 'Unable to process request');
        this.loading.set(false);
      },
    });
  }
}