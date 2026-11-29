export interface LoginRequest {
  username: string; // Can be username or email
  password: string;
}

export interface RegisterRequest {
  email: string;
  username: string;
  password: string;
  redirectUri?: string;
}

export interface AuthResponse {
  access_token: string;
  user: User;
}

export interface User {
  id: string;
  email: string;
  username?: string;
  name?: string;
  emailVerified?: boolean;
  createdAt?: Date;
  updatedAt?: Date;
  authProvider?: string;
  profilePicture?: string;
}

/** Anggota aktif organisasi (GET /auth/organizations/:orgKey/members). */
export interface OrganizationMember {
  userId: string;
  username: string | null;
  email: string;
  profilePicture: string | null;
  role: { name: string; slug: string } | null;
  joinedAt: string;
}

export interface ApiError {
  message: string;
  statusCode?: number;
  /** Kode mesin dari payment-service, mis. WALLET_PIN_INVALID / WALLET_OTP_EXPIRED. */
  code?: string;
  /** Sisa percobaan PIN/OTP bila tersedia. */
  remainingAttempts?: number;
}

export interface Organization {
  id: string;
  name: string;
  orgId: string;
  description?: string | null;
  isActive: boolean;
  isSystemOrg?: boolean;
  permissions?: string[];
  logo?: string | null;
  contactEmail?: string | null;
  createdAt?: Date;
  updatedAt?: Date;
  role?: {
    id: string;
    name: string;
    slug: string;
  };
}

export interface CreateOrganizationRequest {
  name: string;
  orgId?: string;
  description?: string;
  logo?: string;
  contactEmail?: string;
}

export interface UpdateOrganizationRequest {
  name?: string;
  orgId?: string;
  description?: string | null;
  logo?: string | null;
  contactEmail?: string | null;
}

export interface ClientApp {
  id: string;
  appId: string;
  appName: string;
  description?: string;
  contactEmail?: string;
  logo?: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
  lastUsedAt?: Date;
  userId: string;
  orgId: string;
  orgUuid: string;
  appSlug?: string;
  isCoreService?: boolean;
  app_secret?: string; // Only returned once during creation/regeneration
  oauthRedirectUris?: string[];
  loginBackgroundUrl?: string | null;
  brandingUrl?: string | null;
}

/**
 * Body PATCH /auth/client-apps/:id — info umum + branding login.bagdja.com.
 * Field tidak dikirim = tidak diubah; null/"" = kosongkan (branding kembali
 * ke default Bagdja). `appName` tidak boleh kosong.
 */
export interface UpdateClientAppRequest {
  appName?: string;
  description?: string | null;
  contactEmail?: string | null;
  logo?: string | null;
  loginBackgroundUrl?: string | null;
  brandingUrl?: string | null;
}

export interface CreateClientAppRequest {
  app_id: string;
  app_name: string;
  description?: string;
  contact_email?: string;
  logo?: string;
}

export interface Asset {
  id: string;
  orgId: string;
  createdBy: string;
  group: string; // Group name (for backward compatibility)
  groupId: string; // Asset Group ID
  name: string;
  mimeType: string;
  storageKey: string;
  publicUrl?: string;
  size: number;
  width?: number;
  height?: number;
  createdAt: Date;
}

export interface CreateAssetRequest {
  file: File;
  groupId: string; // Asset Group ID
  name?: string;
}

export interface AssetGroup {
  id: string;
  orgId: string;
  name: string;
  description?: string;
  createdBy: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateAssetGroupRequest {
  name: string;
  description?: string;
}

export interface UpdateAssetGroupRequest {
  name?: string;
  description?: string;
  isActive?: boolean;
}

// License Types
export enum LicenseType {
  ORG = "ORG",
  APP = "APP",
}

export enum LicenseStatus {
  AVAILABLE = "AVAILABLE",
  PURCHASED = "PURCHASED",
  REVOKED = "REVOKED",
}

// Dipindah dari bagdja-auth ke bagdja-payment-service (lihat
// refactoring-payment-service.md §3.3). `orgId` sekarang string opaque
// (slug), bukan lagi FK ke tabel organizations.
export interface License {
  id: string;
  appId: string;
  appName?: string;
  type: LicenseType;
  maxUsers: number;
  expTime: number | null;
  price: number;
  currency: string;
  licenseKey: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  metadata: Record<string, any> | null;
  status: LicenseStatus;
  orgId: string | null;
  organizationName?: string | null;
  purchasedAt: Date | null;
  expiresAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateLicenseRequest {
  type: LicenseType;
  maxUsers: number;
  expTime?: number | null;
  price: number;
  currency?: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  metadata?: Record<string, any>;
}

export interface UpdateLicenseRequest {
  type?: LicenseType;
  maxUsers?: number;
  expTime?: number | null;
  price?: number;
  currency?: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  metadata?: Record<string, any>;
}

export interface BuyLicenseResponse {
  licenseId: string;
  licenseKey: string;
  amount: number;
  currency: string;
  platformFeeAmount: number;
  orgId: string | null;
  purchasedAt: Date | null;
  expiresAt: Date | null;
}

// Plan Types — sekarang "Subscription Plan" di bagdja-payment-service
// (merge dgn Plan lama bagdja-auth, lihat refactoring-payment-service.md §3.2).
export enum PlanDuration {
  DAILY = "DAILY",
  WEEKLY = "WEEKLY",
  MONTHLY = "MONTHLY",
  YEARLY = "YEARLY",
}

export interface Plan {
  id: string;
  appId: string;
  orgId: string;
  /** Slug unik per app+org, auto-generate dari `name` kalau tidak diisi */
  code: string;
  name: string;
  description: string | null;
  price: number;
  currency: string;
  duration: PlanDuration;
  durationValue: number | null;
  renewalDay?: number | null;
  /** UI tetap menampilkan sbg list string; disimpan sbg `{ list: string[] }` di `features` */
  features: string[] | null;
  trialPeriodDays: number | null;
  /** Fase 1 freemium-and-trial-subscription-decision.md §2 — null = tidak dibatasi */
  maxRedemptionsPerOwner: number | null;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  metadata: Record<string, any> | null;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreatePlanRequest {
  code?: string;
  name: string;
  description?: string;
  price: number;
  currency?: string;
  duration: PlanDuration;
  durationValue?: number;
  renewalDay?: number | null;
  features?: string[];
  maxRedemptionsPerOwner?: number;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  metadata?: Record<string, any>;
  isActive?: boolean;
}

export interface UpdatePlanRequest {
  code?: string;
  name?: string;
  description?: string;
  price?: number;
  currency?: string;
  duration?: PlanDuration;
  durationValue?: number;
  renewalDay?: number | null;
  features?: string[];
  maxRedemptionsPerOwner?: number;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  metadata?: Record<string, any>;
  isActive?: boolean;
}

// Product Types
export enum ProductStatus {
  ACTIVE = "ACTIVE",
  INACTIVE = "INACTIVE",
}

export interface Product {
  id: string;
  appId: string;
  name: string;
  description: string | null;
  price: number;
  type: string; // Free text
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  metadata: Record<string, any> | null;
  status: ProductStatus;
  isActive: boolean;
  isDynamic: boolean;
  prices?: { currency: string; price: number }[];
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateProductRequest {
  name: string;
  description?: string;
  price: number;
  type: string; // Free text
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  metadata?: Record<string, any>;
  status?: ProductStatus;
  isActive?: boolean;
  isDynamic?: boolean;
  prices?: { currency: string; price: number }[];
}

export interface UpdateProductRequest {
  name?: string;
  description?: string;
  price?: number;
  type?: string; // Free text
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  metadata?: Record<string, any>;
  status?: ProductStatus;
  isActive?: boolean;
  isDynamic?: boolean;
  prices?: { currency: string; price: number }[];
}

// Escrow Product Types — katalog/policy untuk item yang dijual via escrow
// escrow (`bagdja-payment-service` `escrow_products`, tabel dedicated
// sejak 2026-08-19, lihat
// Escrow product configuration from the dedicated payment-service table.
// Terpisah dari `Product` di atas — beda tabel, beda tujuan (policy escrow,
// bukan katalog jualan generik).
export interface EscrowProduct {
  id: string;
  appId: string;
  name: string;
  description: string | null;
  currency: string;
  price: number | null;
  isDynamic: boolean;
  isActive: boolean;
  status: ProductStatus;
  disputeEnabled: boolean;
  fullPaymentRequired: boolean;
  allowedPaymentMethods: string[] | null;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  metadata: Record<string, any> | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateEscrowProductRequest {
  name: string;
  description?: string;
  currency?: string;
  price?: number;
  isDynamic?: boolean;
  isActive?: boolean;
  status?: ProductStatus;
  disputeEnabled?: boolean;
  fullPaymentRequired?: boolean;
  allowedPaymentMethods?: string[];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  metadata?: Record<string, any>;
}

export type UpdateEscrowProductRequest = Partial<CreateEscrowProductRequest>;

// Subscription Types — model BARU dari `bagdja-payment-service`
// (`SubscriptionDto`, lihat refactoring-payment-service.md §7 Track 2
// Fase 1.G). BUKAN pengganti 1:1 model lama `bagdja-auth` yang dihapus di
// Fase 1.D — beda skema total (billing period, proration, wallet-based).
export enum SubscriptionStatus {
  TRIALING = "TRIALING",
  ACTIVE = "ACTIVE",
  PAST_DUE = "PAST_DUE",
  SUSPENDED = "SUSPENDED",
  CANCELLED = "CANCELLED",
  EXPIRED = "EXPIRED",
}

export interface Subscription {
  id: string;
  planId: string;
  /** Diisi client-side dari `getPlans(appId)` — payment-service tidak nge-join plan di response ini */
  planName?: string;
  planCode?: string;
  appId: string;
  orgId: string | null;
  userId: string | null;
  walletId: string;
  platformOrgId: string;
  lockedAmount: number;
  currency: string;
  status: SubscriptionStatus;
  currentPeriodStart: Date;
  currentPeriodEnd: Date;
  nextBillingDate: Date;
  cancelAtPeriodEnd: boolean;
  cancelledAt: Date | null;
  failedAttemptCount: number;
  gracePeriodEndsAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

// App User Types — user yang pernah login ke App lewat OAuth
// (bagdja-auth GET /auth/client-apps/:id/users, sumber view v_client_app_user)
export type AppUserStatus = "Active" | "Inactive";

export interface AppUser {
  id: string;
  email: string;
  username: string;
  name: string | null;
  profilePicture: string | null;
  authProvider: string | null;
  firstLoginAt: string;
  lastLoginAt: string;
  loginCount: number;
  /** Active bila login terakhir dalam 30 hari */
  status: AppUserStatus;
}

export interface AppUserListResponse {
  data: AppUser[];
  total: number;
  page: number;
  limit: number;
}

export interface AppUserListParams {
  page?: number;
  limit?: number;
  search?: string;
  status?: AppUserStatus;
}

export interface Notification {
  id: string;
  userId: string;
  title: string;
  message: string;
  type: string;
  data?: any;
  isRead: boolean;
  createdAt: Date;
  updatedAt: Date;
}

// Message Service Types
export enum ChannelType {
  EMAIL = "email",
  WHATSAPP = "whatsapp",
  SMS = "sms",
}

export enum ProviderType {
  SYSTEM = "system",
  SMTP = "smtp",
  SENDGRID = "sendgrid",
  MAILGUN = "mailgun",
}

/** Pengaturan channel. Nilai rahasia (password, API key) tidak pernah dikirim. */
export interface ChannelSetting {
  id: string;
  appId: string;
  channelType: ChannelType;
  providerType: ProviderType;
  /** Config tanpa field rahasia. */
  config: ChannelConfig;
  /** Semua field yang terisi, termasuk yang rahasia (mis. `pass`). */
  configuredFields: string[];
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ChannelConfig {
  host?: string;
  port?: number;
  secure?: boolean;
  user?: string;
  /** Kosong saat edit = pertahankan nilai tersimpan. */
  pass?: string;
  /** Kosong saat edit = pertahankan nilai tersimpan. */
  apiKey?: string;
  from?: string;
}

export interface MessageTemplate {
  id: string;
  appId: string;
  name: string;
  channelType: ChannelType;
  subject?: string | null;
  content: string;
  description?: string | null;
  createdAt: string;
  updatedAt: string;
}

export type MessageStatus = "pending" | "sent" | "failed";

export interface MessageLog {
  id: string;
  appId: string;
  channelType: ChannelType;
  recipient: string;
  subject?: string | null;
  content: string;
  templateName?: string | null;
  status: MessageStatus;
  errorMessage?: string | null;
  providerType?: string | null;
  /** true = konten dimask (mis. OTP) dan tidak bisa dikirim ulang. */
  isSensitive: boolean;
  metadata?: Record<string, unknown> | null;
  createdAt: string;
}

export interface MessageGridPage<T> {
  data: T[];
  meta: {
    totalItems: number;
    itemCount: number;
    itemsPerPage: number;
    totalPages: number;
    currentPage: number;
  };
}

export interface CreateTemplateRequest {
  name: string;
  channelType: ChannelType;
  subject?: string;
  content: string;
}

export interface UpdateTemplateRequest {
  name?: string;
  channelType?: ChannelType;
  subject?: string;
  content?: string;
}

export interface SetupChannelRequest {
  channelType: ChannelType;
  providerType: ProviderType;
  config: ChannelConfig;
}

export interface TestConnectionRequest {
  to: string;
  channelType: ChannelType;
  providerType: ProviderType;
  config: ChannelConfig;
}
