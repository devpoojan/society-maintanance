import { NextRequest, NextResponse } from 'next/server';
import { requireAdminUser } from '@/lib/auth/server';
import { previewSpecialCharge } from '@/lib/billing/charges';

export async function POST(request: NextRequest) {
  try {
    await requireAdminUser(request);
    const body = await request.json();
    const { amountPaise, targetScope, targetIds } = body;

    if (typeof amountPaise !== 'number' || amountPaise <= 0) {
      return NextResponse.json(
        { success: false, error: 'amountPaise must be a positive integer.' },
        { status: 400 }
      );
    }

    if (!['ALL', 'BLOCK', 'FLAT'].includes(targetScope)) {
      return NextResponse.json(
        { success: false, error: 'targetScope must be ALL, BLOCK, or FLAT.' },
        { status: 400 }
      );
    }

    const preview = await previewSpecialCharge({
      amountPaise,
      targetScope,
      targetIds,
    });

    return NextResponse.json({ success: true, preview });
  } catch (err: any) {
    const status = err.status || 500;
    return NextResponse.json({ success: false, error: err.message || 'Server error' }, { status });
  }
}
