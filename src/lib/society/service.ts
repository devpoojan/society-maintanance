import { adminDb } from '@/lib/firebase/admin';
import { SocietyConfig, Block, MaintenanceCategory, FlatRecord } from '@/types/society';
import { toPaise, addPaise } from '@/lib/formatting/currency';
import { createUserWithMobile } from '@/lib/auth/service';
import { normalizeMobileToE164 } from '@/lib/auth/phone';

export interface SetupPayload {
  societyInfo: {
    name: string;
    address?: string;
    city?: string;
    state?: string;
    pincode?: string;
    contactNumber?: string;
    contactEmail?: string;
    logoUrl?: string;
  };
  structure: {
    wingsEnabled: boolean;
    blocks: string[]; // e.g. ['A', 'B', 'C']
    categories: Array<{ name: string; monthlyAmountRupees: number }>;
  };
  flats: Array<{
    blockName?: string;
    flatNumber: string;
    categoryName: string;
    ownerName: string;
    ownerMobile: string;
    ownerEmail?: string;
    openingDueRupees?: number;
  }>;
  financial: {
    openingDate: string;
    openingCashRupees: number;
    openingBankRupees: number;
  };
  billing: {
    billingDay: number;
    dueDay: number;
    latePenalty: {
      enabled: boolean;
      type: 'FIXED' | 'PERCENTAGE';
      value: number;
      gracePeriodDays: number;
    };
  };
}

/**
 * Checks whether the initial society setup has already been completed.
 */
export async function getSocietyConfig(): Promise<SocietyConfig | null> {
  const doc = await adminDb.collection('society_settings').doc('config').get();
  if (!doc.exists) {
    return null;
  }
  return doc.data() as SocietyConfig;
}

/**
 * Executes the complete atomic first-time setup for the society.
 */
export async function executeSocietySetup(
  payload: SetupPayload,
  adminUid: string
): Promise<{ success: boolean; error?: string }> {
  // Check if setup already completed
  const existingConfig = await getSocietyConfig();
  if (existingConfig && existingConfig.isSetupCompleted) {
    return { success: false, error: 'Society setup has already been completed and activated.' };
  }

  const now = new Date().toISOString();
  const openingCashPaise = toPaise(payload.financial.openingCashRupees || 0);
  const openingBankPaise = toPaise(payload.financial.openingBankRupees || 0);
  const openingAvailablePaise = addPaise(openingCashPaise, openingBankPaise);

  const batch = adminDb.batch();

  // 1. Society Configuration
  const configRef = adminDb.collection('society_settings').doc('config');
  const societyConfig: SocietyConfig = {
    societyName: payload.societyInfo.name.trim(),
    address: payload.societyInfo.address?.trim() || '',
    city: payload.societyInfo.city?.trim() || '',
    state: payload.societyInfo.state?.trim() || '',
    pincode: payload.societyInfo.pincode?.trim() || '',
    contactNumber: payload.societyInfo.contactNumber?.trim() || '',
    contactEmail: payload.societyInfo.contactEmail?.trim() || '',
    logoUrl: payload.societyInfo.logoUrl?.trim() || '',
    wingsEnabled: payload.structure.wingsEnabled,
    isSetupCompleted: true,
    openingDate: payload.financial.openingDate,
    openingCashPaise,
    openingBankPaise,
    billingDay: payload.billing.billingDay,
    dueDay: payload.billing.dueDay,
    latePenalty: payload.billing.latePenalty,
    createdAt: now,
    updatedAt: now,
  };
  batch.set(configRef, societyConfig);

  // 2. Blocks / Wings
  const blockMap = new Map<string, string>(); // blockName -> blockId
  if (payload.structure.wingsEnabled && payload.structure.blocks) {
    for (const bName of payload.structure.blocks) {
      const cleanName = bName.trim().toUpperCase();
      if (!cleanName) continue;
      const blockId = `block_${cleanName}`;
      const blockRef = adminDb.collection('blocks').doc(blockId);
      const blockData: Block = {
        id: blockId,
        name: cleanName,
        normalizedName: cleanName.toLowerCase(),
        status: 'ACTIVE',
        createdAt: now,
      };
      batch.set(blockRef, blockData);
      blockMap.set(cleanName, blockId);
    }
  }

  // 3. Maintenance Categories & Initial Rates
  const categoryMap = new Map<string, { id: string; amountPaise: number }>();
  for (const cat of payload.structure.categories) {
    const cleanCatName = cat.name.trim();
    if (!cleanCatName) continue;
    const catId = `cat_${cleanCatName.toLowerCase().replace(/\s+/g, '_')}`;
    const amountPaise = toPaise(cat.monthlyAmountRupees || 0);

    const catRef = adminDb.collection('maintenance_categories').doc(catId);
    const catData: MaintenanceCategory = {
      id: catId,
      name: cleanCatName,
      monthlyAmountPaise: amountPaise,
      status: 'ACTIVE',
      createdAt: now,
    };
    batch.set(catRef, catData);

    // Initial rate snapshot
    const rateRef = adminDb.collection('maintenance_rates').doc(`rate_${catId}_initial`);
    batch.set(rateRef, {
      categoryId: catId,
      amountPaise,
      effectiveFrom: payload.financial.openingDate,
      createdBy: adminUid,
      createdAt: now,
    });

    categoryMap.set(cleanCatName.toLowerCase(), { id: catId, amountPaise });
  }

  // 4. Flats, Owners, and Opening Dues
  let totalOpeningDuesPaise = 0;
  const ownerAccountMap = new Map<string, string>(); // mobileE164 -> memberUid

  for (const flatItem of payload.flats) {
    const flatNum = flatItem.flatNumber.trim();
    const blockName = flatItem.blockName?.trim().toUpperCase() || '';
    const blockId = blockMap.get(blockName) || null;
    const flatId = blockId ? `${blockName}_${flatNum}` : `flat_${flatNum}`;

    const catInfo = categoryMap.get(flatItem.categoryName.trim().toLowerCase());
    const categoryId = catInfo ? catInfo.id : Array.from(categoryMap.values())[0]?.id || 'cat_default';
    const openingDuePaise = toPaise(flatItem.openingDueRupees || 0);
    totalOpeningDuesPaise = addPaise(totalOpeningDuesPaise, openingDuePaise);

    // Ensure Member Account exists
    let ownerUid: string | null = null;
    if (flatItem.ownerMobile && flatItem.ownerName) {
      try {
        const mobileE164 = normalizeMobileToE164(flatItem.ownerMobile);
        if (ownerAccountMap.has(mobileE164)) {
          ownerUid = ownerAccountMap.get(mobileE164)!;
        } else {
          // Check if already in auth_mappings
          const existingAuth = await adminDb.collection('auth_mappings').doc(mobileE164).get();
          if (existingAuth.exists) {
            ownerUid = existingAuth.data()!.uid;
          } else {
            // Provision initial member login account with default password (owner can reset)
            const newMember = await createUserWithMobile({
              fullName: flatItem.ownerName.trim(),
              mobile: mobileE164,
              password: 'MemberPassword@123',
              role: 'MEMBER',
              email: flatItem.ownerEmail || null,
              mustChangePassword: true,
            });
            ownerUid = newMember.uid;
          }
          if (ownerUid) {
            ownerAccountMap.set(mobileE164, ownerUid);
          }
        }
      } catch (e) {
        console.warn(`Could not create member account for flat ${flatNum}:`, e);
      }
    }

    // Create Flat record
    const flatRef = adminDb.collection('flats').doc(flatId);
    const flatRecord: FlatRecord = {
      id: flatId,
      flatNumber: flatNum,
      normalizedFlatNumber: flatNum.toLowerCase(),
      blockId,
      blockName: blockName || undefined,
      categoryId,
      categoryName: flatItem.categoryName.trim(),
      currentOwnerUid: ownerUid,
      ownerName: flatItem.ownerName.trim(),
      ownerMobile: flatItem.ownerMobile.trim(),
      status: 'ACTIVE',
      openingDuePaise,
      createdAt: now,
      updatedAt: now,
    };
    batch.set(flatRef, flatRecord);

    // Create Ownership Record if owner exists
    if (ownerUid) {
      const ownershipRef = adminDb.collection('ownerships').doc(`own_${flatId}_${ownerUid}`);
      batch.set(ownershipRef, {
        flatId,
        memberUid: ownerUid,
        startDate: payload.financial.openingDate,
        endDate: null,
        status: 'ACTIVE',
        createdAt: now,
      });
    }

    // If flat has opening dues, create historical baseline opening due bill
    if (openingDuePaise > 0) {
      const openingBillRef = adminDb.collection('maintenance_bills').doc(`BILL_${flatId}_OPENING`);
      batch.set(openingBillRef, {
        flatId,
        ownerUidSnapshot: ownerUid,
        billingPeriod: 'OPENING_BALANCE',
        categoryIdSnapshot: categoryId,
        baseAmountPaise: openingDuePaise,
        penaltyAmountPaise: 0,
        paidAmountPaise: 0,
        outstandingAmountPaise: openingDuePaise,
        dueDate: payload.financial.openingDate,
        status: 'UNPAID',
        isOpeningDue: true,
        createdAt: now,
      });
    }
  }

  // 5. Financial Ledger Initial Entry
  const ledgerRef = adminDb.collection('financial_ledger').doc('ENTRY_OPENING_BALANCE');
  batch.set(ledgerRef, {
    entryId: 'ENTRY_OPENING_BALANCE',
    transactionGroupId: 'TX_OPENING_BALANCE',
    sourceType: 'OPENING_BALANCE',
    sourceId: 'config',
    entryType: 'OPENING',
    amountPaise: openingAvailablePaise,
    signedAmountPaise: openingAvailablePaise,
    effectiveDate: payload.financial.openingDate,
    createdAt: now,
    createdBy: adminUid,
    reversalOf: null,
  });

  // 6. Financial Summary Aggregation
  const summaryRef = adminDb.collection('financial_summaries').doc('main');
  batch.set(summaryRef, {
    availableBalancePaise: openingAvailablePaise,
    openingBalancePaise: openingAvailablePaise,
    totalCollectedPaise: 0,
    totalExpensesPaise: 0,
    outstandingDuesPaise: totalOpeningDuesPaise,
    advanceBalancePaise: 0,
    updatedAt: now,
  });

  // 7. Audit Log
  const auditRef = adminDb.collection('audit_logs').doc(`audit_setup_${Date.now()}`);
  batch.set(auditRef, {
    actorUid: adminUid,
    action: 'SOCIETY_SETUP_ACTIVATION',
    entityType: 'SOCIETY',
    entityId: 'config',
    newValues: {
      societyName: payload.societyInfo.name,
      openingAvailablePaise,
      totalFlats: payload.flats.length,
      totalOpeningDuesPaise,
    },
    reason: 'Initial Society Setup Completed and Activated',
    createdAt: now,
  });

  await batch.commit();

  return { success: true };
}
