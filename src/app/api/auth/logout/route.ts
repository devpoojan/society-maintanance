import { NextResponse } from 'next/server';

export async function POST() {
  const response = NextResponse.json({ success: true });
  response.cookies.delete('user_role');
  response.cookies.delete('user_uid');
  return response;
}
