import { PERMISSIONS, type PermissionRequirement } from "@/utils/permissions"

const policy = (
  ...permissions: PermissionRequirement[]
): readonly PermissionRequirement[] => permissions

export const PERMISSION_POLICIES = {
  // Shared across every workspace a feature is registered in
  // (feature-registry.tsx) - one permission, not a per-workspace name,
  // because the backend permission itself doesn't vary by which staff
  // workspace the user reached the feature from.
  categories: policy(PERMISSIONS.categoryRead),
  departments: policy(PERMISSIONS.departmentRead),
  documents: policy(PERMISSIONS.documentRead),

  adminAccessLevels: policy(PERMISSIONS.accessLevelRead),
  adminUsers: policy(PERMISSIONS.userRead),
  // UNISAGE-61: gated strictly on the audit-log API's own permission. Was
  // previously an any-of with llmTraceLogRead as a placeholder for a future
  // LLM trace log page that was never built on this nav slot; a role holding
  // only LLM_TRACE_LOG_READ would land on this page and get a 403 from
  // GET /audit-logs on load, so that placeholder was removed.
  adminLogs: policy(PERMISSIONS.auditLogRead),
  adminModels: policy(PERMISSIONS.chatModelRead),
  // Gated on the usage-log summary API's own read permission - the page's
  // Overview/History tabs load without any budget permission at all; budget
  // mutation controls (the Budgets tab's create/edit/delete actions) are
  // gated separately below by costManagementBudgets.
  costManagement: policy(PERMISSIONS.usageLogRead),
  costManagementBudgets: policy(
    PERMISSIONS.budgetCreate,
    PERMISSIONS.budgetUpdate
  ),
  adminTickets: policy(PERMISSIONS.ticketRead),
  // Everyone's conversations - not conversationRead, which end users hold.
  adminConversations: policy(PERMISSIONS.conversationAdminRead),
  adminConversationsDelete: policy(PERMISSIONS.conversationAdminAll),
  adminUsageLimits: policy(PERMISSIONS.usageLimitPlanRead),
  // UNISAGE-63: gated strictly on the system-health API's own read
  // permission - not superAdminAll (that was adminLogs' original mistake,
  // fixed on the audit-log branch: a workspace-nav permission should map to
  // the one permission that actually gates the page's own data fetch).
  adminHealth: policy(PERMISSIONS.systemHealthRead),
  // UNISAGE-102: gated on the backup API's own read permission, like
  // adminHealth above.
  adminBackups: policy(PERMISSIONS.backupRead),
  // UNISAGE-72: gated strictly on the dashboard-summary API's own read
  // permission, matching adminHealth's precedent above.
  adminOverview: policy(PERMISSIONS.dashboardRead),
  adminRbac: policy(PERMISSIONS.roleRead, PERMISSIONS.permissionRead),
  // UNISAGE-65: gated strictly on the system-config API's own read
  // permission - not superAdminAll (that was adminLogs' mistake, fixed on
  // the audit-log branch: a workspace-nav permission should map to the one
  // permission that actually gates the page's own data fetch).
  adminSettings: policy(PERMISSIONS.systemConfigRead),
  // DOCUMENT_ALL wildcard-satisfies DOCUMENT_READ/DOCUMENT_CREATE (see
  // getResourceWildcard in utils/permissions.ts), so INGEST_ADMIN (which only
  // holds DOCUMENT_ALL) already passes these without listing it explicitly.
  ingesterOverview: policy(PERMISSIONS.documentRead),
  ingesterProcessing: policy(PERMISSIONS.documentCreate),
  ingesterQuality: policy(PERMISSIONS.documentRead),
  ingesterSettings: policy(PERMISSIONS.superAdminAll),
  uploadDocument: policy(PERMISSIONS.documentCreate),
} as const
