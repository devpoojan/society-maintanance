import { adminDb } from '@/lib/firebase/admin';
import { FinanceCategory } from '@/types/incomeExpense';
import { recordAuditLog } from '@/lib/finance/audit';

export const DEFAULT_INCOME_CATEGORIES = [
  { id: 'inc_cat_parking', name: 'Parking Fee' },
  { id: 'inc_cat_donations', name: 'Donations' },
  { id: 'inc_cat_interest', name: 'Bank Interest' },
  { id: 'inc_cat_hall', name: 'Hall Booking' },
  { id: 'inc_cat_other', name: 'Other Income' },
];

export const DEFAULT_EXPENSE_CATEGORIES = [
  { id: 'exp_cat_security', name: 'Security Salary' },
  { id: 'exp_cat_cleaning', name: 'Cleaning Salary' },
  { id: 'exp_cat_electricity', name: 'Electricity' },
  { id: 'exp_cat_water', name: 'Water Supply' },
  { id: 'exp_cat_lift', name: 'Lift Maintenance' },
  { id: 'exp_cat_repairs', name: 'Repairs & Maintenance' },
  { id: 'exp_cat_plumbing', name: 'Plumbing' },
  { id: 'exp_cat_gardening', name: 'Gardening' },
  { id: 'exp_cat_admin', name: 'Administration & Legal' },
  { id: 'exp_cat_other', name: 'Other Expense' },
];

/**
 * Initializes default income and expense categories if not already present.
 */
export async function initializeDefaultCategories(): Promise<void> {
  const batch = adminDb.batch();
  const now = new Date().toISOString();

  for (const cat of DEFAULT_INCOME_CATEGORIES) {
    const docRef = adminDb.collection('finance_categories').doc(cat.id);
    const doc = await docRef.get();
    if (!doc.exists) {
      const record: FinanceCategory = {
        id: cat.id,
        name: cat.name,
        type: 'INCOME',
        isDefault: true,
        status: 'ACTIVE',
        createdAt: now,
      };
      batch.set(docRef, record);
    }
  }

  for (const cat of DEFAULT_EXPENSE_CATEGORIES) {
    const docRef = adminDb.collection('finance_categories').doc(cat.id);
    const doc = await docRef.get();
    if (!doc.exists) {
      const record: FinanceCategory = {
        id: cat.id,
        name: cat.name,
        type: 'EXPENSE',
        isDefault: true,
        status: 'ACTIVE',
        createdAt: now,
      };
      batch.set(docRef, record);
    }
  }

  await batch.commit();
}

/**
 * Retrieves all active categories for income or expense.
 */
export async function getCategories(type: 'INCOME' | 'EXPENSE'): Promise<FinanceCategory[]> {
  const snap = await adminDb
    .collection('finance_categories')
    .where('type', '==', type)
    .where('status', '==', 'ACTIVE')
    .get();

  if (snap.empty) {
    // If empty on first request, auto-initialize defaults
    await initializeDefaultCategories();
    const freshSnap = await adminDb
      .collection('finance_categories')
      .where('type', '==', type)
      .where('status', '==', 'ACTIVE')
      .get();
    return freshSnap.docs.map((d) => d.data() as FinanceCategory);
  }

  return snap.docs.map((d) => d.data() as FinanceCategory);
}

/**
 * Creates a custom category.
 */
export async function createCategory(params: {
  name: string;
  type: 'INCOME' | 'EXPENSE';
  actorUid: string;
}): Promise<FinanceCategory> {
  const { name, type, actorUid } = params;
  if (!name?.trim()) {
    throw new Error('Category name is required.');
  }

  const cleanName = name.trim();
  const prefix = type === 'INCOME' ? 'inc_cat' : 'exp_cat';
  const id = `${prefix}_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
  const now = new Date().toISOString();

  const record: FinanceCategory = {
    id,
    name: cleanName,
    type,
    isDefault: false,
    status: 'ACTIVE',
    createdAt: now,
  };

  await adminDb.collection('finance_categories').doc(id).set(record);

  await recordAuditLog({
    actorUid,
    actorRole: 'ADMIN',
    action: 'CREATE_FINANCE_CATEGORY',
    entityType: 'finance_categories',
    entityId: id,
    newValues: { name: cleanName, type },
  });

  return record;
}
