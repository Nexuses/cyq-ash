import { HttpInterceptorFn, HttpResponse, HttpRequest, HttpHandlerFn, HttpEvent } from '@angular/common/http';
import { Observable, of } from 'rxjs';
import { MOCK_EXECUTIVE_DATA } from './mock-data';

export const mockApiInterceptor: HttpInterceptorFn = (req: HttpRequest<unknown>, next: HttpHandlerFn): Observable<HttpEvent<unknown>> => {
  const fullUrl = req.url;
  
  // Clean url to path
  let path = fullUrl;
  if (path.startsWith('http://') || path.startsWith('https://')) {
    try {
      const parsed = new URL(path);
      path = parsed.pathname;
    } catch {
      path = path.split('?')[0];
    }
  } else {
    path = path.split('?')[0];
  }
  path = path.replace(/\/+$/, '');

  // Find matching endpoint in MOCK_EXECUTIVE_DATA
  for (const [key, data] of Object.entries(MOCK_EXECUTIVE_DATA)) {
    const cleanKey = key.replace(/\/+$/, '');
    if (path === cleanKey || path.endsWith(cleanKey) || cleanKey.endsWith(path)) {
      return of(new HttpResponse({ status: 200, body: data }));
    }
  }

  // Handle /notifications/my or other notification endpoints
  if (path.includes('notifications')) {
    return of(new HttpResponse({
      status: 200,
      body: { items: [], total: 0, unread_count: 0, skip: 0, limit: 20 }
    }));
  }

  // Handle auth endpoints
  if (path.includes('/auth/me') || path.includes('/user/me')) {
    return of(new HttpResponse({
      status: 200,
      body: {
        id: 'user_demo_admin',
        email: 'admin@cyq.ai',
        first_name: 'Security',
        last_name: 'Lead',
        role: 'Administrator',
        job_title: 'CISO / Platform Lead',
        status: 'ACTIVE'
      }
    }));
  }

  // Let local asset requests (e.g. /assets/...) pass through
  if (path.startsWith('/assets') || req.url.includes('/assets/')) {
    return next(req);
  }

  console.warn('[MockApiInterceptor] Returning fallback empty 200 for:', req.url);
  return of(new HttpResponse({ status: 200, body: {} }));
};
