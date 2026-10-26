import { NextRequest, NextResponse } from 'next/server';
import { getAuthenticatedUser } from '@/lib/auth/server';
import { adminDb } from '@/lib/firebase/admin';
import { FlatRecord } from '@/types/society';
import { MaintenanceBill, SpecialChargeAssessment } from '@/types/billing';
import { PaymentRecord, AdvanceCreditRecord } from '@/types/payment';
import { addPaise } from '@/lib/formatting/currency';

export async function GET(request: NextRequest) {
  try {
    const user = await getAuthenticatedUser(request);
    if (!user) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    // 1. Fetch flats owned by this member
    const ownershipsSnap = await adminDb
      .collection('ownerships')
      .where('memberUid', '==', user.uid)
      .where('status', '==', 'ACTIVE')
      .get();

    if (ownershipsSnap.empty) {
      return NextResponse.json({
        success: true,
        data: {
          ownedFlats: [],
          activeFlat: null,
          metrics: {
            outstandingDuesPaise: 0,
            advanceBalancePaise: 0,
            lastPaymentDate: null,
            lastPaymentAmountPaise: 0,
          },
          bills: [],
          specialCharges: [],
          payments: [],
        },
      });
    }

    const ownedFlatIds = ownershipsSnap.docs.map((d) => d.data().flatId);

    // Fetch details for all owned flats
    const ownedFlats: Array<{ id: string; flatNumber: string; blockName?: string }> = [];
    for (const fId of ownedFlatIds) {
      const fDoc = await adminDb.collection('flats').doc(fId).get();
      if (fDoc.exists) {
        const fData = fDoc.data() as FlatRecord;
        ownedFlats.push({
          id: fData.id,
          flatNumber: fData.flatNumber,
          blockName: fData.blockName,
        });
      }
    }

    // 2. Resolve Active Flat
    const { searchParams } = new URL(request.url);
    const requestedFlatId = searchParams.get('flatId');
    const activeFlatId = requestedFlatId && ownedFlatIds.includes(requestedFlatId)
      ? requestedFlatId
      : ownedFlatIds[0];

    const activeFlatDoc = await adminDb.collection('flats').doc(activeFlatId).get();
    const activeFlat = activeFlatDoc.exists ? (activeFlatDoc.data() as FlatRecord) : null;

    // 3. Fetch Maintenance Bills for active flat
    const billsSnap = await adminDb
      .collection('maintenance_bills')
      .where('flatId', '==', activeFlatId)
      .get();

    const bills = billsSnap.docs
      .map((d) => d.data() as MaintenanceBill)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

    let outstandingPaise = 0;
    bills.forEach((b) => {
      outstandingPaise = addPaise(outstandingPaise, b.outstandingAmountPaise);
    });

    // 4. Fetch Special Charge Assessments for active flat
    const chargesSnap = await adminDb
      .collection('special_charge_assessments')
      .where('flatId', '==', activeFlatId)
      .get();

    const specialCharges = chargesSnap.docs.map((d) => d.data() as SpecialChargeAssessment);
    specialCharges.forEach((sc) => {
      outstandingPaise = addPaise(outstandingPaise, sc.outstandingAmountPaise);
    });

    // 5. Fetch Active Advance Credits
    const advancesSnap = await adminDb
      .collection('advance_credits')
      .where('flatId', '==', activeFlatId)
      .where('status', '==', 'ACTIVE')
      .get();

    let advanceBalancePaise = 0;
    advancesSnap.forEach((d) => {
      const adv = d.data() as AdvanceCreditRecord;
      advanceBalancePaise = addPaise(advanceBalancePaise, adv.remainingAmountPaise);
    });

    // 6. Fetch Payments History for active flat
    const paymentsSnap = await adminDb
      .collection('payments')
      .where('flatId', '==', activeFlatId)
      .get();

    const payments = paymentsSnap.docs
      .map((d) => d.data() as PaymentRecord)
      .sort((a, b) => b.paymentDate.localeCompare(a.paymentDate));

    const lastPayment = payments.find((p) => p.status === 'POSTED') || null;

    return NextResponse.json({
      success: true,
      data: {
        ownedFlats,
        activeFlat,
        metrics: {
          outstandingDuesPaise: outstandingPaise,
          advanceBalancePaise,
          lastPaymentDate: lastPayment?.paymentDate || null,
          lastPaymentAmountPaise: lastPayment?.amountPaise || 0,
        },
        bills,
        specialCharges,
        payments,
      },
    });
  } catch (err: any) {
    console.error('Error in Member Dashboard API:', err);
    return NextResponse.json({ success: false, error: err.message || 'Server error' }, { status: 500 });
  }
}
