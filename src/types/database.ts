export type UserRole = 'realtor' | 'admin';

export type SubscriptionStatus = 'trial' | 'active' | 'expired' | 'blocked';

export type PropertyType =
  | 'Casa'
  | 'Apartamento'
  | 'Terreno'
  | 'Comercial'
  | 'Rural';

export type PropertyPurpose = 'Venda' | 'Aluguel';

export type PropertyStatus = 'Disponível' | 'Reservado' | 'Vendido' | 'Alugado';

export type LeadStage =
  | 'new'
  | 'contacted'
  | 'visit'
  | 'proposal'
  | 'closed'
  | 'lost';

export type VisitStatus = 'scheduled' | 'completed' | 'canceled';

export interface Profile {
  id: string;
  email: string;
  full_name: string;
  agency_name: string;
  creci: string;
  slug: string;
  phone: string;
  avatar_url: string;
  bio: string;
  role: UserRole;
  subscription_status: SubscriptionStatus;
  trial_ends_at: string | null;
  subscription_ends_at: string | null;
  paid_at?: string | null;
  amount_paid?: number | null;
  has_seeded?: boolean;
  created_at: string;
  updated_at?: string;
}

export interface Property {
  id: string;
  realtor_id: string;
  title: string;
  type: PropertyType;
  purpose: PropertyPurpose;
  price: number;
  condo_fee: number;
  iptu: number;
  city: string;
  neighborhood: string;
  address: string;
  hide_exact_address: boolean;
  area_m2: number;
  bedrooms: number;
  suites: number;
  bathrooms: number;
  parking_spots: number;
  description: string;
  images: string[];
  status: PropertyStatus;
  is_published: boolean;
  created_at: string;
  updated_at?: string;
}

export interface Lead {
  id: string;
  realtor_id: string;
  property_id: string | null;
  name: string;
  phone: string;
  stage: LeadStage;
  notes: string;
  created_at: string;
  updated_at?: string;
}

export interface Visit {
  id: string;
  realtor_id: string;
  property_id: string;
  lead_id: string | null;
  client_name: string;
  client_phone: string;
  visit_date: string; // YYYY-MM-DD
  visit_time: string; // HH:mm
  status: VisitStatus;
  notes: string;
  created_at?: string;
  updated_at?: string;
}

export interface PixPayment {
  id: string;
  user_id: string;
  mp_payment_id: string | null;
  mp_qr_code: string | null;
  mp_qr_code_base64: string | null;
  ticket_url?: string | null;
  amount: number;
  status: 'pending' | 'approved' | 'rejected' | 'cancelled' | 'expired';
  paid_at: string | null;
  subscription_expires_at: string | null;
  created_at: string;
  updated_at?: string;
}

/**
 * Unified subscription view used by PaywallPixScreen and subscriptionService
 * (mirrors the reference SaaS architecture while reading from profiles + pix_payments).
 */
export interface UserSubscription {
  user_id: string;
  status: SubscriptionStatus;
  trial_ends_at: string | null;
  paid_at: string | null;
  subscription_expires_at: string | null;
  amount_paid: number | null;
  mp_payment_id: string | null;
  mp_qr_code: string | null;
  mp_qr_code_base64: string | null;
}

export type PropertyInput = Omit<Property, 'id' | 'realtor_id' | 'created_at' | 'updated_at'>;
export type LeadInput = Omit<Lead, 'id' | 'realtor_id' | 'created_at' | 'updated_at'>;
export type VisitInput = Omit<Visit, 'id' | 'realtor_id' | 'created_at' | 'updated_at'>;
