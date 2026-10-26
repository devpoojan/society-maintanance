import { NextResponse } from 'next/server';
import { generateFlatImportTemplate } from '@/lib/society/excel';
import { adminDb } from '@/lib/firebase/admin';

export async function GET() {
  try {
    // Attempt to load existing categories if configured
    const categoriesSnapshot = await adminDb.collection('maintenance_categories').get();
    let categories: string[] = [];

    if (!categoriesSnapshot.empty) {
      categories = categoriesSnapshot.docs.map((doc) => doc.data().name as string);
    } else {
      categories = ['1 BHK', '2 BHK', '3 BHK', 'Shop'];
    }

    const buffer = generateFlatImportTemplate(categories);

    return new NextResponse(buffer as any, {
      status: 200,
      headers: {
        'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'Content-Disposition': 'attachment; filename="society_flats_import_template.xlsx"',
      },
    });
  } catch (err) {
    console.error('Error generating Excel template:', err);
    return NextResponse.json({ error: 'Failed to generate template' }, { status: 500 });
  }
}
