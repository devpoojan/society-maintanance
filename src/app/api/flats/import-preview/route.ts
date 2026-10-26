import { NextRequest, NextResponse } from 'next/server';
import { parseFlatImportFile } from '@/lib/society/excel';

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get('file') as File | null;
    const wingsEnabled = formData.get('wingsEnabled') === 'true';
    const categoriesJson = formData.get('categories') as string | null;

    if (!file) {
      return NextResponse.json({ error: 'No Excel file uploaded' }, { status: 400 });
    }

    const categories: string[] = categoriesJson ? JSON.parse(categoriesJson) : ['1 BHK', '2 BHK', '3 BHK', 'Shop'];
    const arrayBuffer = await file.arrayBuffer();
    const result = parseFlatImportFile(arrayBuffer, categories, wingsEnabled);

    return NextResponse.json(result);
  } catch (err: any) {
    console.error('Error previewing Excel import:', err);
    return NextResponse.json({ error: err.message || 'Failed to parse Excel file' }, { status: 500 });
  }
}
