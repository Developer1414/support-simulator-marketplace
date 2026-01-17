export enum UserSegment {
  NEW = 'Новый',
  REGULAR = 'Стандарт',
  VIP = 'Premium',
  AT_RISK = 'Риск-мониторинг',
  BLOCKED = 'Заблокирован'
}

export enum OrderStatus {
  PENDING = 'Ожидает оплаты',
  PAID = 'Оплачен',
  SHIPPED = 'В пути',
  DELIVERED = 'Доставлен',
  CANCELLED = 'Отменен',
  RETURNED = 'Возврат'
}

export interface Address {
  id: string;
  type: 'Дом' | 'Работа' | 'ПВЗ';
  fullAddress: string;
  city: string;
  zip: string;
  comment?: string;
}

export interface Order {
  id: string;
  date: string;
  total: number;
  status: OrderStatus;
  items: string[];
  trackingNumber?: string;
  weightKg: number;
  deliveryMethod: string;
}

export interface Payment {
  id: string;
  orderId: string;
  amount: number;
  method: string;
  status: 'Success' | 'Failed' | 'Refunded';
  date: string;
  transactionId: string;
}

export interface Refund {
  id: string;
  orderId: string;
  amount: number;
  reason: string;
  status: 'Pending' | 'Approved' | 'Rejected';
  date: string;
}

export interface Subscription {
  isActive: boolean;
  planName: string;
  expiresAt: string;
  autoRenew: boolean;
}

export interface SystemLog {
  id: string;
  date: string;
  action: string;
  ip: string;
  device: string;
}

export interface LinkedAccount {
  id: string;
  relation: 'Wife' | 'Husband' | 'Child' | 'Duplicate IP';
  name: string;
  userId: string;
}

export interface UserData {
  id: string;
  name: string;
  birthDate: string;
  email: string;
  isEmailVerified: boolean;
  phone: string;
  isPhoneVerified: boolean;
  
  passportSeries: string;
  passportNumber: string;
  inn: string;
  registrationIp: string;
  lastLoginIp: string;
  deviceType: string;
  userAgent: string;
  
  segment: UserSegment;
  registeredDate: string;
  loyaltyPoints: number;
  marketingConsent: boolean;
  
  notes: string;
  currentIssueContext: string;

  addresses: Address[];
  orders: Order[];
  payments: Payment[];
  refunds: Refund[];
  subscription: Subscription;
  
  // Extended Data
  systemLogs: SystemLog[];
  linkedAccounts: LinkedAccount[];
  documentsUploaded: boolean;
}

export interface ChatMessage {
  id: string;
  sender: 'operator' | 'client' | 'system' | 'supervisor';
  text: string;
  timestamp: Date;
}

export interface QACheck {
  id: string;
  relatedMessageId: string;
  score: number; 
  comment: string;
  isCritical: boolean;
  penaltyAmount: number;
  type: 'QA' | 'SECURITY';
}

export interface OperatorStats {
  chatsHandled: number;
  averageResponseTime: number; 
  kpiScore: number; 
  balance: number;
  strikes: number; 
  totalFines: number;
  successfulResolutions: number;
  shiftDurationMinutes: number;
}

export interface WalletTransaction {
    id: string;
    amount: number;
    type: 'earning' | 'fine' | 'withdrawal';
    description: string;
    date: Date;
}

export interface Session {
  id: string;
  userData: UserData;
  chatMessages: ChatMessage[];
  supervisorMessages: ChatMessage[];
  isClientTyping: boolean;
  isSupervisorTyping: boolean;
  unreadCount: number;
  lastActivity: Date;
  status: 'active' | 'closed';
}