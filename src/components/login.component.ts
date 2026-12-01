import { Injectable } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class RoleService {
  private readonly storageKey = 'currentRole';

  setRole(role: string) {
    localStorage.setItem(this.storageKey, role);
  }

  getRole(): string | null {
    return localStorage.getItem(this.storageKey) || 'Administrator';
  }

  clearRole() {
    localStorage.removeItem(this.storageKey);
  }
}
