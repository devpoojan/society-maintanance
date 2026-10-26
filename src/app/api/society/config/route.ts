import { NextResponse } from 'next/server';
import { getSocietyConfig } from '@/lib/society/service';

export async function GET() {
  try {
    const config = await getSocietyConfig();
    return NextResponse.json({
      success: true,
      config,
      isSetupCompleted: Boolean(config?.isSetupCompleted),
    });
  } catch (err: any) {
    console.error('Error fetching society config:', err);
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
