export const PERMISSION_CODE_MAP: Record<string, string> = {
  'dash-view': 'DASHBOARD_VIEW',
  'dash-export': 'DASHBOARD_EXPORT',
  'dash-customize': 'DASHBOARD_CUSTOMIZE',

  'user-view': 'USER_VIEW',
  'user-create': 'USER_CREATE',
  'user-edit': 'USER_EDIT',
  'user-delete': 'USER_DELETE',
  'user-status': 'USER_STATUS',

  'role-view': 'ROLE_VIEW',
  'role-create': 'ROLE_CREATE',
  'role-edit': 'ROLE_EDIT',
  'role-delete': 'ROLE_DELETE',
  'role-assign': 'ROLE_ASSIGN',

  'audit-view': 'AUDIT_VIEW',
  'audit-create': 'AUDIT_CREATE',
  'audit-edit': 'AUDIT_EDIT',
  'audit-delete': 'AUDIT_DELETE',
  'audit-approve': 'AUDIT_APPROVE',

  'evidence-view': 'EVIDENCE_VIEW',
  'evidence-submit': 'EVIDENCE_SUBMIT',
  'evidence-review': 'EVIDENCE_REVIEW',
  'evidence-approve': 'EVIDENCE_APPROVE',
  'evidence-delete': 'EVIDENCE_DELETE',

  'risk-view': 'RISK_VIEW',
  'risk-create': 'RISK_CREATE',
  'risk-edit': 'RISK_EDIT',
  'risk-delete': 'RISK_DELETE',
  'risk-assess': 'RISK_ASSESS',

  'comp-view': 'COMPLIANCE_VIEW',
  'comp-update': 'COMPLIANCE_UPDATE',
  'comp-report': 'COMPLIANCE_REPORT',

  'report-view': 'REPORT_VIEW',
  'report-create': 'REPORT_CREATE',
  'report-export': 'REPORT_EXPORT',
  'report-schedule': 'REPORT_SCHEDULE',

  'settings-view': 'SETTINGS_VIEW',
  'settings-edit': 'SETTINGS_EDIT',
  'settings-org': 'SETTINGS_ORG',
  'settings-license': 'SETTINGS_LICENSE'
};

export const BASE_URL = "http://localhost:8000"