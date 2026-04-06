import { Component, inject, ChangeDetectorRef } from '@angular/core';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule, FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';

const API_URL = 'http://localhost:8000/api';

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule, CommonModule, FormsModule],
  templateUrl: './login.html',
  styleUrl: './login.css',
})
export class Login {
  private fb = inject(FormBuilder);
  private http = inject(HttpClient);
  private router = inject(Router);
  private cdr = inject(ChangeDetectorRef);

  isLoading = false;
  showPassword = false;
  rememberMe = false;
  showForgotPassword = false;
  otpStep = 1;
  errorMessage = '';
  successMessage = '';

  loginForm: FormGroup = this.fb.group({
    username: ['', Validators.required],
    password: ['', Validators.required]
  });

  forgotForm: FormGroup = this.fb.group({
    email: ['', [Validators.required, Validators.email]]
  });

  resetForm: FormGroup = this.fb.group({
    code: ['', [Validators.required, Validators.minLength(6), Validators.maxLength(6)]],
    new_password: ['', [Validators.required, Validators.minLength(8)]]
  });

  isFieldInvalid(field: string): boolean {
    const control = this.loginForm.get(field);
    return !!(control?.invalid && control?.touched);
  }

  isFieldValid(field: string): boolean {
    const control = this.loginForm.get(field);
    return !!(control?.valid && control?.touched);
  }

  togglePassword() {
    this.showPassword = !this.showPassword;
  }

  backToLogin() {
    this.showForgotPassword = false;
    this.otpStep = 1;
    this.errorMessage = '';
    this.successMessage = '';
    this.forgotForm.reset();
    this.resetForm.reset();
  }

  onSubmit() {
    if (this.loginForm.valid) {
      this.isLoading = true;
      this.errorMessage = '';
      const { username, password } = this.loginForm.value;
      this.http.post(`${API_URL}/login/`, { username, password }).subscribe({
        next: (response: any) => {
          this.isLoading = false;
          if (this.rememberMe) {
            localStorage.setItem('access_token', response.access);
            localStorage.setItem('refresh_token', response.refresh);
          } else {
            sessionStorage.setItem('access_token', response.access);
            sessionStorage.setItem('refresh_token', response.refresh);
          }
          this.router.navigate(['/home']);
        },
        error: () => {
          this.isLoading = false;
          this.errorMessage = 'Usuario o contrasena incorrectos.';
        }
      });
    } else {
      this.loginForm.markAllAsTouched();
    }
  }

  onForgotPassword() {
    if (this.forgotForm.valid) {
      this.isLoading = true;
      this.errorMessage = '';
      this.successMessage = '';
      const { email } = this.forgotForm.value;
      this.http.post(`${API_URL}/forgot-password/`, { email }).subscribe({
        next: () => {
          this.isLoading = false;
          this.successMessage = 'Codigo enviado. Revisa la consola del servidor.';
          this.otpStep = 2;
          this.cdr.detectChanges();
        },
        error: () => {
          this.isLoading = false;
          this.errorMessage = 'Ocurrio un error. Intenta de nuevo.';
        }
      });
    }
  }

  onResetPassword() {
    if (this.resetForm.valid) {
      this.isLoading = true;
      this.errorMessage = '';
      const email = this.forgotForm.value.email;
      const { code, new_password } = this.resetForm.value;
      this.http.post(`${API_URL}/reset-password/`, { email, code, new_password }).subscribe({
        next: () => {
          this.isLoading = false;
          this.successMessage = 'Contrasena cambiada exitosamente! Ya podes iniciar sesion.';
          setTimeout(() => this.backToLogin(), 2000);
        },
        error: () => {
          this.isLoading = false;
          this.errorMessage = 'Codigo invalido o expirado.';
        }
      });
    }
  }
}