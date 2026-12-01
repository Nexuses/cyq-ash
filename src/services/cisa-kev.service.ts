import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, of } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { BASE_URL } from '../constants';

export interface KevCveItem {
  cve: string;
  name: string;
  technique: string;
  likelihood: 'High' | 'Medium' | 'Low';
  ransomware: boolean;
  notes: string;
}

export interface BandConfig {
  name: 'High' | 'Medium' | 'Low';
  baseGrowth: number;
  existingKev: number;
  color: string;
  lightColor: string;
}

export interface CostOfDoingNothingApiResponse {
  status: string;
  fetched_at?: string;
  open_critical_gaps: {
    total: number;
    max: number;
    high: number;
    medium: number;
    low: number;
  };
  bands: {
    High: BandConfig;
    Medium: BandConfig;
    Low: BandConfig;
  };
  matching_cisa_kev: {
    total: number;
    ransomware_linked: number;
    ransomware_techniques_count?: number;
    total_techniques_count?: number;
    high_likelihood_matches: number;
    tactics: string[];
    most_cisa_kev_matched?: string;
  };
  threat_coverage_domains: string[];
  kev_items: KevCveItem[];
  mitre_technique_summary: {
    top_technique: string;
    top_technique_name: string;
    total_techniques_spanned: number;
  };
}

@Injectable({
  providedIn: 'root'
})
export class CisaKevService {
  private http = inject(HttpClient);
  private readonly apiUrl = `${BASE_URL}/executive-dashboard/cost-of-doing-nothing`;

  getCostOfDoingNothingData(): Observable<CostOfDoingNothingApiResponse | null> {
    return this.http.get<CostOfDoingNothingApiResponse>(this.apiUrl).pipe(
      catchError(err => {
        console.warn('[CisaKevService] Could not fetch live CISA KEV data from backend:', err);
        return of(null);
      })
    );
  }

  syncLiveData(): Observable<CostOfDoingNothingApiResponse | null> {
    return this.http.post<CostOfDoingNothingApiResponse>(`${this.apiUrl}/sync`, {}).pipe(
      catchError(err => {
        console.warn('[CisaKevService] Sync failed:', err);
        return of(null);
      })
    );
  }

  getExcelDownloadUrl(): string {
    return `${this.apiUrl}/excel`;
  }
}
