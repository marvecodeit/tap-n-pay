export interface Student {
  student_id: string;
  name: string;
  profile_image_url?: string | null;
  is_profile_complete?: boolean;
  email?: string;
  phone?: string;
  created_at: string;
  active_card_id?: string;
  balance?: number; // kobo
}

export interface AuthenticatedStudent {
  student_id: string;
  name: string;
  email: string;
  phone?: string;
  created_at: string;
  department: string;
  faculty: string;
  level: string;
  profile_image_url?: string | null;
  is_profile_complete: boolean;
}

export interface StudentRegistrationRequest {
  fullname: string;
  matric_id: string;
  email: string;
  password: string;
  phoneNumber: string;
  department: string;
  faculty: string;
  level: string;
  profileImage: File;
}

export interface AuthTokenResponse {
  accessToken: string;
}

export interface StudentWalletTransaction {
  id: string;
  type: "credit" | "debit";
  amountKobo: number;
  balanceAfterKobo: number;
  reference: string;
  description: string | null;
  createdAt: string;
}

export interface StudentWalletResponse {
  id: string;
  balanceKobo: number;
  transactions: StudentWalletTransaction[];
}

export interface StudentLoginRequest {
  identifier: string;
  password: string;
}

export interface StudentRegistrationResponse {
  message: string;
}

export interface StudentCreateRequest {
  name: string;
  student_id: string;
  email?: string;
  phone?: string;
  initial_balance_kobo?: number;
}

export interface Card {
  card_id: string; // 12-16 char alphanumeric
  student_id: string;
  student_name: string;
  balance: number; // kobo integer
  version: number;
  blocked: number; // 0 or 1
  issued_at: string;
  profile_image_url?: string | null;
  is_profile_complete?: boolean;
  department?: string;
  faculty?: string;
  level?: string;
}

export type TransactionStatus = "PENDING" | "APPROVED" | "VOID" | "SYNCED" | "FAILED";

export interface Transaction {
  txn_id: string;
  card_id: string;
  student_name?: string;
  amount: number; // kobo integer
  terminal_id: string;
  cashier_id: string;
  created_at: string;
  status: TransactionStatus;
  synced_at?: string | null;
  verification_code?: string;
}

export interface SyncUploadBatch {
  terminal_id: string;
  cashier_id: string;
  client_time: string;
  transactions: Transaction[];
  last_version?: number;
}

export interface SyncResponse {
  accepted_txn_ids: string[];
  rejected_txns: Array<{ txn_id: string; reason: string }>;
  balance_updates: Card[];
  server_time: string;
  server_version: number;
}

export interface TopUpRequest {
  card_id?: string;
  student_id?: string;
  amount_kobo: number;
  email: string;
}

export interface TopUpInitResponse {
  authorization_url: string;
  access_code: string;
  reference: string;
}

export interface PaystackInitializeRequest {
  amountKobo: number;
}

export interface PaystackInitializeResponse {
  reference: string;
  authorizationUrl: string;
  accessCode: string;
}

export interface PaystackConfigResponse {
  publicKey: string;
}

export interface PaystackPaymentTransaction {
  id: string;
  userId: string;
  amountKobo: number;
  currency: string;
  provider: string;
  providerPaymentId: string | null;
  reference: string;
  authorizationUrl: string | null;
  status: "pending" | "success" | "failed" | "abandoned";
  paidAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AdminLoginRequest {
  email: string;
  password: string;
}

export interface AdminLoginResponse {
  accessToken: string;
  admin: { id: string; email: string };
}

export interface AdminStudentRecord {
  id: string;
  matricId: string;
  name: string;
  email: string;
  department: string;
  faculty: string;
  level: string;
  isVerified: boolean;
  walletBalance: string | null;
  createdAt: string;
}

export interface AdminPaymentRecord {
  id: string;
  userId: string;
  studentName: string | null;
  matricId: string | null;
  amountKobo: number;
  currency: string;
  reference: string;
  providerPaymentId: string | null;
  status: "pending" | "success" | "failed" | "abandoned";
  paidAt: string | null;
  createdAt: string;
}

export interface AdminOverview {
  totalStudents: number;
  totalPayments: number;
  successfulPayments: number;
  pendingPayments: number;
  successfulAmountKobo: number | string;
}

export interface RefundRequest {
  refund_id: string;
  txn_id: string;
  card_id: string;
  amount: number;
  reason: string;
  cashier_id?: string;
  status: "PENDING" | "APPROVED" | "REJECTED";
  created_at: string;
}

export interface ReconciliationReport {
  date: string;
  total_wallet_balance_kobo: number;
  total_paystack_balance_kobo: number;
  total_fees_kobo: number;
  total_payouts_kobo: number;
  difference_kobo: number;
  is_balanced: boolean;
  total_transactions_count: number;
  total_voids_count: number;
  total_refunds_count: number;
}
