import { NextRequest, NextResponse } from 'next/server';
import { runFinancialReconciliation, repairFinancialSummaryFromLedger } from '@/lib/finance/reconciliation';
import { adminDb } from '@/lib/firebase/admin';
import { UserRecord } from '@/types/auth';

export async function GET(request: NextRequest) {
  try {
    const adminUid = request.cookies.get('user_uid')?.value;
    if (!adminUid) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const userDoc = await adminDb.collection('users').doc(adminUid).get();
    if (!userDoc.exists || (userDoc.data() as UserRecord).role !== 'ADMIN') {
      return NextResponse.json({ success: false, error: 'Forbidden. Admin privileges required.' }, { status: 403 });
    }

    const report = await runFinancialReconciliation();
    return NextResponse.json({ success: true, report });
  } catch (err: any) {
    console.error('Reconciliation error:', err);
    return NextResponse.json({ success: false, error: err.message || 'Server error' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const adminUid = request.cookies.get('user_uid')?.value;
    if (!adminUid) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const userDoc = await adminDb.collection('users').doc(adminUid).get();
    if (!userDoc.exists || (userDoc.data() as UserRecord).role !== 'ADMIN') {
      return NextResponse.json({ success: false, error: 'Forbidden. Admin privileges required.' }, { status: 403 });
    }

    const repairedSummary = await repairFinancialSummaryFromLedger();
    const updatedReport = await runFinancialReconciliation();

    return NextResponse.json({
      success: true,
      message: 'Financial summary successfully repaired from ledger source of truth.',
      summary: repairedSummary,
      report: updatedReport,
    });
  } catch (err: any) {
    console.error('Repair summary error:', err);
    return NextResponse.json({ success: false, error: err.message || 'Server error' }, { status: 500 });
  }
}
