/**
 * API Configuration for VetHub Enterprise
 */

import { ApiClientConfig } from './types';

/**
 * API Base URL from environment or default to localhost
 */
export const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5001/api/v1';

/**
 * API Request timeout in milliseconds (7 minutes)
 */
export const API_TIMEOUT = 420000;

/**
 * Default cache duration in milliseconds (5 minutes)
 */
export const DEFAULT_CACHE_DURATION = 5 * 60 * 1000;

/**
 * Default retry configuration
 */
export const DEFAULT_RETRY_ATTEMPTS = 0;
export const DEFAULT_RETRY_DELAY = 1000;

/**
 * Default headers for all API requests
 */
export const DEFAULT_HEADERS = {
  'Content-Type': 'application/json',
  'Accept': 'application/json',
};

/**
 * API Client configuration
 */
export const apiClientConfig: ApiClientConfig = {
  baseURL: API_BASE_URL,
  timeout: API_TIMEOUT,
  headers: DEFAULT_HEADERS,
  withCredentials: true, // Include cookies for session management
};

/**
 * API Endpoints
 */
export const ENDPOINTS = {
  // Authentication
  AUTH: {
    LOGIN: '/auth/login',
    SIGNUP: '/auth/signup',
    LOGOUT: '/auth/logout',
    REFRESH: '/auth/refresh',
    ME: '/auth/me',
    FORGOT_PASSWORD: '/auth/forgot-password',
    VERIFY_RESET_OTP: '/auth/verify-reset-otp',
    RESET_PASSWORD: '/auth/reset-password',
    SEND_VERIFICATION_OTP: '/auth/send-verification-otp',
    VERIFY_ACCOUNT: '/auth/verify-account',
    GOOGLE: '/auth/google',
    GOOGLE_CALLBACK: '/auth/google/callback',
    LINKED_ACCOUNTS: '/auth/linked-accounts',
    SWITCH_PERSONA: '/auth/switch-persona',
  },

  // Pet-owner portal — client-facing surface (separate from staff routes).
  // Public discovery/auth + ownership-scoped /me/* data.
  PORTAL: {
    CLINIC_SEARCH: '/portal/clinics/search',
    CLINIC_NEAREST: '/portal/clinics/nearest',
    SIGNUP: '/portal/signup',
    ACCEPT_INVITE: '/portal/accept-invite',
    MY_CLINICS: '/portal/me/clinics',
    JOIN_CLINIC: (clinicId: string | number) => `/portal/me/clinics/${clinicId}/join`,
    PETS: '/portal/me/pets',
    AVATAR: '/portal/me/avatar',
    AVATAR_UPLOAD_URL: '/portal/me/avatar/upload-url',
    PET_RECORDS: (petId: string | number) => `/portal/me/pets/${petId}/records`,
    APPOINTMENTS: '/portal/me/appointments',
    APPOINTMENT_DETAIL: (appointmentId: string | number) => `/portal/me/appointments/${appointmentId}`,
    APPOINTMENT_CANCEL: (appointmentId: string | number) => `/portal/me/appointments/${appointmentId}/cancel`,
    APPOINTMENT_RESCHEDULE: (appointmentId: string | number) => `/portal/me/appointments/${appointmentId}/reschedule`,
    APPOINTMENT_RATING: (appointmentId: string | number) => `/portal/me/appointments/${appointmentId}/rating`,
    REMINDERS: '/portal/me/reminders',
    MESSAGES: '/portal/me/messages',
    MESSAGES_READ: '/portal/me/messages/read',
    INVOICES: '/portal/me/invoices',
    INVOICE_PAY: (appointmentId: string | number) => `/portal/me/invoices/${appointmentId}/pay/initiate`,
    INVOICE_STATUS: (appointmentId: string | number) => `/portal/me/invoices/${appointmentId}/status`,
    PET_MEMORIES: (petId: string | number) => `/portal/me/pets/${petId}/memories`,
    PET_MEMORY_UPLOAD_URL: (petId: string | number) => `/portal/me/pets/${petId}/memories/upload-url`,
    MEMORY: (memoryId: string | number) => `/portal/me/memories/${memoryId}`,
  },

  // Staff side of platform messaging — the same thread the pet-owner portal
  // chats on (clinic-scoped via x-clinic-id).
  MESSAGING: {
    CLIENT_THREAD: (clientId: string | number) => `/messages/client/${clientId}`,
    CLIENT_READ: (clientId: string | number) => `/messages/client/${clientId}/read`,
    // Is WhatsApp configured for this clinic, and is Meta's 24-hour window
    // still open for this client? Asked before the staff member starts typing.
    WHATSAPP_STATUS: (clientId: string | number) => `/messages/client/${clientId}/whatsapp-status`,
    SEND: '/messages',
    UNREAD: '/messages/unread',
    INBOX: '/messages/inbox',
  },

  // Verification / business-document review (clinic + supplier owners submit;
  // platform admin approves).
  VERIFICATION: {
    CLINIC: (clinicId: string | number) => `/clinics/${clinicId}/verification`,
    CLINIC_DOCS: (clinicId: string | number) => `/clinics/${clinicId}/verification/documents`,
    CLINIC_DOC: (clinicId: string | number, docId: string | number) => `/clinics/${clinicId}/verification/documents/${docId}`,
    SUPPLIER: (supplierId: string | number) => `/suppliers/${supplierId}/verification`,
    SUPPLIER_DOCS: (supplierId: string | number) => `/suppliers/${supplierId}/verification/documents`,
    SUPPLIER_DOC: (supplierId: string | number, docId: string | number) => `/suppliers/${supplierId}/verification/documents/${docId}`,
    ADMIN_LIST: '/admin/verifications',
    ADMIN_ENTITY: (type: string, id: string | number) => `/admin/verifications/${type}/${id}`,
    ADMIN_APPROVE: (type: string, id: string | number) => `/admin/verifications/${type}/${id}/approve`,
    ADMIN_REJECT: (type: string, id: string | number) => `/admin/verifications/${type}/${id}/reject`,
    ADMIN_REVOKE: (type: string, id: string | number) => `/admin/verifications/${type}/${id}/revoke`,
  },

  // Clinic-side WhatsApp admin. The Meta WEBHOOK is not here — it is
  // unauthenticated by necessity and lives outside the API client entirely.
  WHATSAPP: {
    CONFIG: '/whatsapp/config',
    CONFIG_TEST: '/whatsapp/config/test',
    AUTO_REMINDERS: '/whatsapp/config/auto-reminders',
    UNMATCHED: '/whatsapp/unmatched',
    UNMATCHED_COUNT: '/whatsapp/unmatched/count',
    UNMATCHED_CONVERT: (id: string | number) => `/whatsapp/unmatched/${id}/convert`,
    UNMATCHED_DISMISS: (id: string | number) => `/whatsapp/unmatched/${id}/dismiss`,
    BILL_NOTICE: (billId: string | number) => `/whatsapp/bills/${billId}/notice`,
  },

  // The evening summary email (255) — settings, preview, test send.
  DIGEST: {
    SETTINGS: '/digest/settings',
    PREVIEW: '/digest/preview',
    TEST: '/digest/test',
  },

  // Admin email broadcasts to clients
  BROADCASTS: {
    BASE: '/broadcasts',
    RECIPIENT_COUNT: '/broadcasts/recipient-count',
    SEGMENT_COUNT: '/broadcasts/segment/count',
    SEGMENT_SEND: '/broadcasts/segment/send',
  },

  // Users
  USERS: {
    BASE: '/users',
    BY_ID: (id: number) => `/users/${id}`,
  },

  // Clinics
  CLINICS: {
    BASE: '/clinics',
    BY_ID: (id: number) => `/clinics/${id}`,
    USER_CLINICS: '/clinics/user-clinics',
  },

  // Partner Clinics — public clinic directory for partnership pages (any authenticated user)
  PARTNER_CLINICS: {
    BASE: '/partner-clinics',
    SEARCH: '/partner-clinics/search',
  },

  // Handshakes — clinic-to-clinic partnership requests
  HANDSHAKES: {
    BASE: '/handshakes',
    BY_ID: (id: string | number) => `/handshakes/${id}`,
    ACCEPT: (id: string | number) => `/handshakes/${id}/accept`,
    REJECT: (id: string | number) => `/handshakes/${id}/reject`,
    PRICES: (id: string | number) => `/handshakes/${id}/prices`,
    AGREE_PRICE: (id: string | number) => `/handshakes/${id}/prices/agree`,
  },

  VISIT_JOBS: {
    BASE: '/visit-jobs',
    BY_ID: (id: string | number) => `/visit-jobs/${id}`,
    ELIGIBLE_PARTNERS: '/visit-jobs/eligible-partners',
  },

  // Clients
  SERVICES: {
    BASE: '/services',
    CATALOG: '/services/catalog',
    BY_ID: (id: number | string) => `/services/${id}`,
    OVERRIDE: (id: number | string) => `/services/${id}/override`,
  },

  CLIENTS: {
    BASE: '/clients',
    WALK_IN: '/clients/walk-in',
    DUPLICATES: '/clients/duplicates',
    BY_ID: (id: number) => `/clients/${id}`,
    TRANSACTIONS: (id: number) => `/clients/${id}/transactions`,
    DISCOUNTS: (id: number) => `/clients/${id}/discounts`,
    ACTIVE_DISCOUNTS: (id: number) => `/clients/${id}/discounts/active`,
    DISCOUNT_BY_ID: (clientId: number, discountId: number) => `/clients/${clientId}/discounts/${discountId}`,
    REDEEM_DISCOUNT: (clientId: number, discountId: number) => `/clients/${clientId}/discounts/${discountId}/redeem`,
  },

  // Pets
  PETS: {
    BASE: '/pets',
    ORPHANED: '/pets/orphaned',
    BY_ID: (id: number) => `/pets/${id}`,
    TRANSACTIONS: (id: number) => `/pets/${id}/transactions`,
    SNAPSHOT: (id: number) => `/pets/${id}/snapshot`,
    TIMELINE: (id: number) => `/pets/${id}/timeline`,
  },

  // Inpatient / hospitalization
  INPATIENT: {
    BASE: '/inpatient',
    BOARD: '/inpatient/board',
    BY_ID: (id: string | number) => `/inpatient/${id}`,
    DISCHARGE: (id: string | number) => `/inpatient/${id}/discharge`,
    BILL: (id: string | number) => `/inpatient/${id}/bill`,
    REOPEN: (id: string | number) => `/inpatient/${id}/reopen`,
    BACKDATE: (id: string | number) => `/inpatient/${id}/backdate`,
    RATE: (id: string | number) => `/inpatient/${id}/rate`,
    REMOVE: (id: string | number) => `/inpatient/${id}/remove`,
    VITALS: (id: string | number) => `/inpatient/${id}/vitals`,
    LOGS: (id: string | number) => `/inpatient/${id}/logs`,
    LOG_BY_ID: (logId: string | number) => `/inpatient/logs/${logId}`,
  },

  // Boarding
  BOARDING: {
    BASE: '/boarding',
    OCCUPANCY: '/boarding/occupancy',
    BY_ID: (id: string | number) => `/boarding/${id}`,
    BILL: (id: string | number) => `/boarding/${id}/bill`,
    REOPEN: (id: string | number) => `/boarding/${id}/reopen`,
    LOGS: (id: string | number) => `/boarding/${id}/logs`,
    LOG_BY_ID: (id: string | number, logId: string | number) => `/boarding/${id}/logs/${logId}`,
  },

  // Vaccine / bundle packages
  VACCINE_PACKAGES: {
    BASE: '/vaccine-packages',
    BY_ID: (id: string | number) => `/vaccine-packages/${id}`,
    APPLY: (id: string | number) => `/vaccine-packages/${id}/apply`,
  },

  // Deworming module records
  DEWORMING_RECORDS: {
    BASE: '/deworming-records',
    BY_ID: (id: string | number) => `/deworming-records/${id}`,
    ADMINISTER: (id: string | number) => `/deworming-records/${id}/administer`,
  },

  // Procedure recipe templates (Billable Items wave)
  PROCEDURE_TEMPLATES: {
    BASE: '/procedure-templates',
    BY_ID: (id: string | number) => `/procedure-templates/${id}`,
    COPY: (id: string | number) => `/procedure-templates/${id}/copy`,
    PREVIEW: (id: string | number) => `/procedure-templates/${id}/preview`,
    APPLY: (id: string | number) => `/procedure-templates/${id}/apply`,
    APPLICATIONS: '/procedure-templates/applications',
    APPLICATION: (id: string | number) => `/procedure-templates/applications/${id}`,
    REEVALUATE: (id: string | number) => `/procedure-templates/applications/${id}/reevaluate`,
    APP_ITEMS: (id: string | number) => `/procedure-templates/applications/${id}/items`,
  },

  // Workflow templates — the dynamic visit form builder (backend 136)
  WORKFLOW_TEMPLATES: {
    BASE: '/workflow-templates',
    BY_ID: (id: string | number) => `/workflow-templates/${id}`,
    RESOLVE: '/workflow-templates/resolve',
    SHARED: '/workflow-templates/shared',
    FIELDS: '/workflow-templates/fields',
    FORK: (id: string | number) => `/workflow-templates/${id}/fork`,
    VISIBILITY: (id: string | number) => `/workflow-templates/${id}/visibility`,
  },

  // Service bundles
  SERVICE_BUNDLES: {
    BASE: '/service-bundles',
    BY_ID: (id: string | number) => `/service-bundles/${id}`,
    APPLY: (id: string | number) => `/service-bundles/${id}/apply`,
  },

  // Laboratory + Imaging records
  LAB_RECORDS: { BASE: '/lab-records', BY_ID: (id: string | number) => `/lab-records/${id}` },
  IMAGING_RECORDS: { BASE: '/imaging-records', BY_ID: (id: string | number) => `/imaging-records/${id}` },
  GROOMING_RECORDS: { BASE: '/grooming-records', BY_ID: (id: string | number) => `/grooming-records/${id}` },
  SURGERY_RECORDS: { BASE: '/surgery-records', BY_ID: (id: string | number) => `/surgery-records/${id}` },
  TRIAGE_RECORDS: {
    BASE: '/triage-records',
    BY_ID: (id: string | number) => `/triage-records/${id}`,
    BY_APPOINTMENT: (appointmentId: string | number) => `/triage-records/by-appointment/${appointmentId}`,
    MONITORING: (id: string | number) => `/triage-records/${id}/monitoring`,
    TIMELOG: (id: string | number) => `/triage-records/${id}/timelog`,
    INTERVENTION_FEE: (appointmentId: string | number) => `/triage-records/by-appointment/${appointmentId}/intervention-fee`,
  },
  PETSHOP: { CHECKOUT: '/petshop/checkout', STATS: '/petshop/stats', SUMMARY: '/petshop/summary', CLIENT_SALES: (clientId: string | number) => `/petshop/clients/${clientId}/sales` },
  RECORD_SHARES: { BASE: '/record-shares', ACCESS_LOG: '/record-shares/access-log' },

  // Consumables (items used on an appointment, billable or not)
  CONSUMABLES: {
    FOR_APPOINTMENT: (appointmentId: string | number) => `/appointments/${appointmentId}/consumables`,
    BY_ID: (id: string | number) => `/consumables/${id}`,
  },

  // Reminders
  REMINDERS: {
    BASE: '/reminders',
    TODAY: '/reminders/today',
    BY_ID: (id: string | number) => `/reminders/${id}`,
    APPOINTMENT: (id: string | number) => `/reminders/${id}/appointment`,
  },

  // Visits
  APPOINTMENTS: {
    BASE: '/appointments',
    BY_ID: (id: number) => `/appointments/${id}`,
    TASKS: (id: number) => `/appointments/${id}/tasks`,
    TASK_BY_ID: (appointmentId: number, taskId: number) => `/appointments/${appointmentId}/tasks/${taskId}`,
    PAYMENT: (id: number) => `/appointments/${id}/payment`,
    PAYMENT_INITIATE: (id: number) => `/appointments/${id}/payment/initiate`,
    PAYMENT_STATUS: (id: number) => `/appointments/${id}/payment/status`,
    FINALIZE: (id: number) => `/appointments/${id}/finalize`,
    GROOMING: (id: number | string) => `/appointments/${id}/grooming`,
  },

  // Bulk data imports (CSV/XLSX)
  IMPORTS: {
    FOR_ENTITY: (entity: 'clients' | 'pets' | 'inventory' | 'staff' | 'supplier-products') => `/imports/${entity}`,
  },

  // Payment Gateways — per-owner BYOK config. Scope = 'clinic' | 'supplier'
  // routes onto the matching backend mount point.
  PAYMENT_GATEWAYS: {
    FOR_CLINIC: (clinicId: number | string) => `/clinics/${clinicId}/payment-gateways`,
    BY_PROVIDER: (clinicId: number | string, provider: string) =>
      `/clinics/${clinicId}/payment-gateways/${provider}`,
    TEST: (clinicId: number | string, provider: string) =>
      `/clinics/${clinicId}/payment-gateways/${provider}/test`,
    ACTIVE: (clinicId: number | string, provider: string) =>
      `/clinics/${clinicId}/payment-gateways/${provider}/active`,
    FOR_SUPPLIER: (supplierId: number | string) => `/suppliers/${supplierId}/payment-gateways`,
    SUPPLIER_BY_PROVIDER: (supplierId: number | string, provider: string) =>
      `/suppliers/${supplierId}/payment-gateways/${provider}`,
    SUPPLIER_TEST: (supplierId: number | string, provider: string) =>
      `/suppliers/${supplierId}/payment-gateways/${provider}/test`,
    SUPPLIER_ACTIVE: (supplierId: number | string, provider: string) =>
      `/suppliers/${supplierId}/payment-gateways/${provider}/active`,
  },

  // Transactions
  TRANSACTIONS: {
    BASE: '/transactions',
    BY_ID: (id: number) => `/transactions/${id}`,
  },

  // Dashboard / cross-clinic summaries (cached aggregates)
  SUMMARIES: {
    BASE: '/summaries',
    CLINIC_STATS: '/summaries/clinic-stats',
  },

  // Medical Records
  MEDICAL_RECORDS: {
    BASE: '/medical-records',
    BY_ID: (id: number) => `/medical-records/${id}`,
  },

  // Inventory
  INVENTORY: {
    BASE: '/inventory',
    BY_ID: (id: number) => `/inventory/${id}`,
    DASHBOARD: '/inventory/dashboard',
    REPORTS: '/inventory/reports',
    EXPIRY: '/inventory/expiry',
    ANALYTICS: (id: string | number) => `/inventory/${id}/analytics`,
    /** Stock a product straight off the global VetHubCore catalog (287). */
    FROM_CATALOG: '/inventory/from-catalog',
  },

  // Referrals
  REFERRALS: {
    BASE: '/referrals',
    BY_ID: (id: number) => `/referrals/${id}`,
  },

  // Stock Movements
  STOCK_MOVEMENTS: {
    BASE: '/stock-movements',
    BY_ITEM: (inventoryItemId: number) => `/stock-movements/item/${inventoryItemId}`,
    TRACK_MEDICATION: '/stock-movements/track-medication',
    RESTOCK: '/stock-movements/restock',
    RECEIVE: '/stock-movements/receive',
    BY_APPOINTMENT: (appointmentId: number) => `/stock-movements/appointment/${appointmentId}/medications`,
  },

  // Suppliers
  SUPPLIERS: {
    BASE: '/suppliers',
    BY_ID: (id: number) => `/suppliers/${id}`,
    REGISTER: '/suppliers/register',
    QUICK_ADD: '/suppliers/quick-add',
  },

  // Supplier Products
  SUPPLIER_PRODUCTS: {
    BASE: '/supplier-products',
    BY_ID: (id: number) => `/supplier-products/${id}`,
    BY_SUPPLIER: (supplierId: number) => `/supplier-products/supplier/${supplierId}`,
  },

  // Supplier Branches
  SUPPLIER_BRANCHES: {
    BASE: '/supplier-branches',
    BY_ID: (id: number) => `/supplier-branches/${id}`,
  },

  // Supplier Employees
  SUPPLIER_EMPLOYEES: {
    BASE: '/supplier-employees',
    INVITE: '/supplier-employees/invite',
    BY_ID: (id: number) => `/supplier-employees/${id}`,
  },

  // Supplier Orders (for suppliers to view orders placed with them)
  SUPPLIER_ORDERS: {
    BASE: '/supplier-orders',
    BY_ID: (id: number) => `/supplier-orders/${id}`,
    UPDATE_STATUS: (id: number) => `/supplier-orders/${id}/status`,
  },

  // Supplier POS — the counter till. Distinct from SUPPLIER_ORDERS, which is
  // the wholesale side (clinics ordering FROM this supplier).
  SUPPLIER_POS: {
    ME: '/supplier-pos/me',
    CATALOG: '/supplier-pos/catalog',
    CATEGORIES: '/supplier-pos/categories',
    PRODUCT_STATS: '/supplier-pos/stats/products',
    SCAN: (code: string) => `/supplier-pos/scan/${encodeURIComponent(code)}`,
    PREVIEW: '/supplier-pos/sales/preview',
    SALES: '/supplier-pos/sales',
    SALE_BY_ID: (id: string) => `/supplier-pos/sales/${id}`,
    VOID: (id: string) => `/supplier-pos/sales/${id}/void`,
    SHIFT: '/supplier-pos/shift',
    TOTALS: '/supplier-pos/totals',
  },

  // Purchase Orders
  PURCHASE_ORDERS: {
    BASE: '/purchase-orders',
    BY_ID: (id: string) => `/purchase-orders/${id}`,
    STATUS: (id: string) => `/purchase-orders/${id}/status`,
  },

  // FX (foreign exchange rates + conversion)
  FX: {
    RATES: '/fx/rates',
    CONVERT: '/fx/convert',
  },

  // Uploads — presigned PUT URLs for direct-to-storage uploads (R2 / Spaces / S3)
  UPLOADS: {
    SIGNED_URL: '/uploads/signed-url',
  },

  // AI — multi-turn chat + note generation
  AI: {
    CHAT: '/ai/chat',
    CONVERSATIONS: '/ai/conversations',
    CONVERSATION_SUMMARY: (id: string | number) => `/ai/conversations/${id}/summary`,
    CONVERSATION_DAYLOG_DRAFT: (id: string | number) => `/ai/conversations/${id}/day-log-draft`,
    CONVERSATION_VISIT_DRAFT: (id: string | number) => `/ai/conversations/${id}/visit-draft`,
    SERVICE_NOTE: '/ai/service-note',
    VISIT_SUMMARY: '/ai/visit-summary',
    ANALYZE: '/ai/analyze',
  },

  // Task attachments — per appointment task
  TASK_ATTACHMENTS: {
    ADD: (appointmentId: string | number, taskId: string | number) =>
      `/appointments/${appointmentId}/tasks/${taskId}/attachments`,
    REMOVE: (appointmentId: string | number, taskId: string | number, index: number) =>
      `/appointments/${appointmentId}/tasks/${taskId}/attachments/${index}`,
  },
} as const;

/**
 * HTTP Status Codes
 */
export const HTTP_STATUS = {
  OK: 200,
  CREATED: 201,
  NO_CONTENT: 204,
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  UNPROCESSABLE_ENTITY: 422,
  INTERNAL_SERVER_ERROR: 500,
  SERVICE_UNAVAILABLE: 503,
} as const;

