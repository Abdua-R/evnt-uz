import { api } from './api';

interface ReportPayload {
  report_type: 'event' | 'user';
  reported_event_id?: string;
  reported_user_id?: string;
  reason: string;
}

export interface ReportItem {
  id: string;
  report_type: 'event' | 'user' | 'contact';
  reason: string;
  subject?: string;
  contact_name?: string;
  contact_email?: string;
  status: 'pending' | 'reviewed' | 'dismissed';
  created_at: string;
  reporter: { id: string; name: string; email: string } | null;
  reported_user: { id: string; name: string; email: string } | null;
  reported_event: { id: string; title: string } | null;
}

export interface ReportsResponse {
  reports: ReportItem[];
  total: number;
}

const reportService = {
  submitReport(reportType: 'event' | 'user', targetId: string, reason: string) {
    const payload: ReportPayload = {
      report_type: reportType,
      reason,
      ...(reportType === 'event'
        ? { reported_event_id: targetId }
        : { reported_user_id: targetId }),
    };
    return api.post<{ success: boolean; message: string }>('/reports', payload);
  },

  getAdminReports(params?: { report_type?: string; status?: string; skip?: number; limit?: number }) {
    const query = new URLSearchParams();
    if (params?.report_type) query.set('report_type', params.report_type);
    if (params?.status) query.set('status', params.status);
    if (params?.skip) query.set('skip', String(params.skip));
    if (params?.limit) query.set('limit', String(params.limit));
    const qs = query.toString();
    return api.get<ReportsResponse>(`/reports/admin${qs ? `?${qs}` : ''}`);
  },

  getMyEventReports(eventId?: string) {
    const query = eventId ? `?event_id=${eventId}` : '';
    return api.get<ReportsResponse>(`/reports/my-events${query}`);
  },

  updateReportStatus(reportId: string, status: 'reviewed' | 'dismissed') {
    return api.put<{ success: boolean; message: string }>(`/reports/${reportId}/status`, { status });
  },

  submitContactMessage(data: { name: string; email: string; subject: string; message: string }) {
    return api.post<{ success: boolean; message: string }>('/reports/contact', data);
  },
};

export default reportService;
