import { Paise } from '@/lib/formatting/currency';

export type PenaltyType = 'FIXED' | 'PERCENTAGE';

export interface LatePenaltyConfig {
  enabled: boolean;
  type: PenaltyType;
  value: number; // Flat rupee amount or percentage value (e.g. 100 for ₹100 or 2 for 2%)
  gracePeriodDays: number;
}

export interface SocietyConfig {
  societyName: string;
  address?: string;
  city?: string;
  state?: string;
  pincode?: string;
  contactNumber?: string;
  contactEmail?: string;
  logoUrl?: string;
  wingsEnabled: boolean;
  isSetupCompleted: boolean;
  openingDate: string;
  openingCashPaise: Paise;
  openingBankPaise: Paise;
  billingDay: number; // 1 to 28
  dueDay: number; // 1 to 28
  latePenalty: LatePenaltyConfig;
  createdAt: string;
  updatedAt: string;
}

export interface Block {
  id: string;
  name: string;
  normalizedName: string;
  status: 'ACTIVE' | 'INACTIVE';
  createdAt: string;
}

export interface MaintenanceCategory {
  id: string;
  name: string;
  monthlyAmountPaise: Paise;
  status: 'ACTIVE' | 'INACTIVE';
  createdAt: string;
}

export interface FlatRecord {
  id: string;
  flatNumber: string;
  normalizedFlatNumber: string;
  blockId: string | null;
  blockName?: string;
  categoryId: string;
  categoryName?: string;
  currentOwnerUid: string | null;
  ownerName?: string;
  ownerMobile?: string;
  status: 'ACTIVE' | 'INACTIVE';
  openingDuePaise: Paise;
  createdAt: string;
  updatedAt: string;
}

export interface ExcelImportRow {
  rowIndex: number;
  blockName?: string;
  flatNumber: string;
  categoryName: string;
  ownerName: string;
  ownerMobile: string;
  ownerEmail?: string;
  openingDueRupees?: number;
  isValid: boolean;
  errors: string[];
}
