import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Observable } from 'rxjs';
import { BASE_URL } from '../constants';

export interface TechHierarchyItem {
  tech: string;
  label: string;
  total_controls: number;
}

export interface DomainHierarchyItem {
  domain: string;
  total_controls: number;
  technologies: TechHierarchyItem[];
}

export interface WidgetScope {
  domain: string; // 'All Domains' or specific domain name
  tech: string;   // 'All Technologies' or specific tech code
  techLabel: string;
}

@Injectable({
  providedIn: 'root'
})
export class WidgetScopeService {
  private http = inject(HttpClient);

  private readonly _scope$ = new BehaviorSubject<WidgetScope>({
    domain: 'All Domains',
    tech: 'All Technologies',
    techLabel: 'All Technologies'
  });

  private readonly _hierarchy$ = new BehaviorSubject<DomainHierarchyItem[]>([]);

  public readonly scope$: Observable<WidgetScope> = this._scope$.asObservable();
  public readonly hierarchy$: Observable<DomainHierarchyItem[]> = this._hierarchy$.asObservable();

  constructor() {
    this.loadHierarchy();
  }

  public get currentScope(): WidgetScope {
    return this._scope$.getValue();
  }

  public loadHierarchy(): void {
    const url = `${BASE_URL}/executive-dashboard/domain-hierarchy`;
    this.http.get<{ hierarchy: DomainHierarchyItem[] }>(url).subscribe({
      next: (res) => {
        if (res && Array.isArray(res.hierarchy)) {
          this._hierarchy$.next(res.hierarchy);
        }
      },
      error: (err) => {
        console.error('Failed to load domain hierarchy:', err);
      }
    });
  }

  public setScope(domain: string, tech: string = 'All Technologies', techLabel?: string): void {
    const normalizedDomain = domain && domain.trim() ? domain.trim() : 'All Domains';
    const normalizedTech = tech && tech.trim() ? tech.trim() : 'All Technologies';
    const label = techLabel || (normalizedTech === 'All Technologies' ? 'All Technologies' : normalizedTech);

    this._scope$.next({
      domain: normalizedDomain,
      tech: normalizedTech,
      techLabel: label
    });
  }

  public resetScope(): void {
    this.setScope('All Domains', 'All Technologies', 'All Technologies');
  }
}
