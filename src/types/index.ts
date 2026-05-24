export enum CmsRole {
  Administrator = 'administrator',
  Analyst = 'analyst',
  SupportAgent = 'support_agent',
}
export enum MemberStatus {
  PendingVerification = 'pending_verification',
  Active = 'active',
  Suspended = 'suspended',
}
export enum OrderType {
  Buy = 'buy',
  Sell = 'sell',
}
export enum OrderStatus {
  Executed = 'executed',
  Rejected = 'rejected',
}
export enum TransactionType {
  Deposit = 'deposit',
  Withdrawal = 'withdrawal',
  Buy = 'buy',
  Sell = 'sell',
  ManualAdjustment = 'manual_adjustment',
}
export enum WithdrawalStatus {
  Pending = 'pending',
  Approved = 'approved',
  Rejected = 'rejected',
}
export class JwtPayload {
  sub!: string;
  email!: string;
  type!: 'member' | 'cms';
  role?: CmsRole;
}
export interface PaginationQuery {
  page?: number;
  limit?: number;
}
export interface PaginatedResult<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}
