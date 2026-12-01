import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { BASE_URL } from '../constants';

export interface Notification {
  id: string;
  user_id: string;
  title: string;
  message: string;
  notification_type: string;
  related_id?: string | null;
  is_read: boolean;
  created_at: string;
  updated_at: string;
}

export type NotificationResponse = Notification;

export interface NotificationListResponse {
  items: Notification[];
  total: number;
  unread_count: number;
  skip: number;
  limit: number;
}

export interface ParticipantChange {
  id: string;
  participantId: string;
  participantName: string;
  changeType: 'EDIT' | 'DELETE';
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  requestedBy: string;
  requestedByName: string;
  requestedData?: any;
  reason?: string;
  createdAt: string;
  updatedAt: string;
}

@Injectable({
  providedIn: 'root'
})
export class NotificationService {
  private baseUrl = `${BASE_URL}/notifications`;
  private adminBaseUrl = `${BASE_URL}/admin`;

  constructor(private http: HttpClient) {}

  /**
   * Get user's notifications
   */
  getNotifications(_userId: string, skip: number = 0, limit: number = 20): Observable<NotificationListResponse> {
    return this.http.get<NotificationListResponse>(`${this.baseUrl}/my`, {
      params: {
        skip: String(skip),
        limit: String(limit)
      },
      withCredentials: true
    });
  }

  getMyNotifications(skip: number = 0, limit: number = 20, unreadOnly: boolean = false): Observable<NotificationListResponse> {
    return this.http.get<NotificationListResponse>(`${this.baseUrl}/my`, {
      params: {
        skip: String(skip),
        limit: String(limit),
        unread_only: String(unreadOnly)
      },
      withCredentials: true
    });
  }

  /**
   * Mark notification as read
   */
  markAsRead(notificationId: string, _userId?: string): Observable<Notification> {
    return this.http.patch<Notification>(
      `${this.baseUrl}/${notificationId}/read`,
      {},
      {
        withCredentials: true
      }
    );
  }

  markAllRead(): Observable<{ updated: number }> {
    return this.http.patch<{ updated: number }>(
      `${this.baseUrl}/read-all`,
      {},
      { withCredentials: true }
    );
  }

  deleteNotification(notificationId: string): Observable<{ deleted: boolean }> {
    return this.http.delete<{ deleted: boolean }>(`${this.baseUrl}/${notificationId}`, {
      withCredentials: true
    });
  }

  /**
   * Get pending participant change requests (admin only)
   */
  getPendingChanges(skip: number = 0, limit: number = 100): Observable<any> {
    return this.http.get<any>(`${this.adminBaseUrl}/participant-changes/pending`, {
      params: {
        skip: String(skip),
        limit: String(limit)
      },
      withCredentials: true
    });
  }

  /**
   * Approve a participant change request (admin only)
   */
  approveChange(changeId: string, comment: string = ''): Observable<any> {
    return this.http.post<any>(
      `${this.adminBaseUrl}/participant-changes/${changeId}/approve`,
      { approval_comment: comment },
      { withCredentials: true }
    );
  }

  /**
   * Reject a participant change request (admin only)
   */
  rejectChange(changeId: string, reason: string = ''): Observable<any> {
    return this.http.post<any>(
      `${this.adminBaseUrl}/participant-changes/${changeId}/reject`,
      { rejection_reason: reason },
      { withCredentials: true }
    );
  }
}
