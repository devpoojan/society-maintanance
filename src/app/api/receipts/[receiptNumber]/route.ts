import { NextRequest, NextResponse } from 'next/server';
import { getAuthenticatedUser } from '@/lib/auth/server';
import { adminDb } from '@/lib/firebase/admin';
import { ReceiptRecord } from '@/types/payment';
import { SocietyConfig } from '@/types/society';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ receiptNumber: string }> }
) {
  try {
    const user = await getAuthenticatedUser(request);
    if (!user) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const { receiptNumber } = await params;
    if (!receiptNumber) {
      return NextResponse.json({ success: false, error: 'Receipt number required' }, { status: 400 });
    }

    // Query receipt
    const receiptSnap = await adminDb
      .collection('receipts')
      .where('receiptNumber', '==', receiptNumber)
      .limit(1)
      .get();

    if (receiptSnap.empty) {
      return NextResponse.json({ success: false, error: 'Receipt not found' }, { status: 404 });
    }

    const receipt = receiptSnap.docs[0].data() as ReceiptRecord;

    // IDOR Protection: If member, must own the flat
    if (user.role === 'MEMBER') {
      const ownershipDoc = await adminDb
        .collection('ownerships')
        .doc(`own_${receipt.flatId}_${user.uid}`)
        .get();

      if (!ownershipDoc.exists) {
        return NextResponse.json(
          { success: false, error: 'Forbidden. You do not own the flat for this receipt.' },
          { status: 403 }
        );
      }
    }

    // Also fetch society config for header info
    const configDoc = await adminDb.collection('society_settings').doc('config').get();
    const config = configDoc.exists ? (configDoc.data() as SocietyConfig) : null;

    return NextResponse.json({
      success: true,
      receipt,
      society: config
        ? {
            societyName: config.societyName,
            address: config.address,
            city: config.city,
            pincode: config.pincode,
            contactNumber: config.contactNumber,
            logoUrl: config.logoUrl,
          }
        : null,
    });
  } catch (err: any) {
    console.error('Error fetching receipt:', err);
    return NextResponse.json({ success: false, error: err.message || 'Server error' }, { status: 500 });
  }
}
