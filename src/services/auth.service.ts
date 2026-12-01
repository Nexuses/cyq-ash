import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable, of } from 'rxjs';

export interface UserIdentity {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  role: string;
  job_role?: string;
  job_title?: string;
  status: string;
  country?: string;
  photo?: string;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly defaultUser: UserIdentity = {
    id: 'user_demo_admin',
    email: 'admin@cyq.ai',
    first_name: 'Security',
    last_name: 'Lead',
    role: 'Administrator',
    job_title: 'CISO / Platform Lead',
    status: 'ACTIVE'
  };

  private currentUserSubject = new BehaviorSubject<UserIdentity | null>(this.defaultUser);
  public currentUser$ = this.currentUserSubject.asObservable();

  isAuthenticated(): boolean {
    return true;
  }

  getCurrentUser(): Observable<UserIdentity | null> {
    return of(this.defaultUser);
  }

  getUserRole(): string {
    return 'Administrator';
  }

  logout(): void {}
}
