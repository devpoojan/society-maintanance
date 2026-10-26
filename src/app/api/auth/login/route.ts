import { NextRequest, NextResponse } from 'next/server';
import { loginSchema } from '@/lib/auth/validation';
import { verifyMobileCredentials } from '@/lib/auth/service';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parseResult = loginSchema.safeParse(body);

    if (!parseResult.success) {
      return NextResponse.json(
        {
          success: false,
          error: 'INVALID_INPUT',
          details: parseResult.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const { mobile, password } = parseResult.data;
    const result = await verifyMobileCredentials(mobile, password);

    if (!result.success) {
      if (result.error === 'ACCOUNT_DISABLED') {
        return NextResponse.json(
          { success: false, error: 'ACCOUNT_DISABLED' },
          { status: 403 }
        );
      }
      return NextResponse.json(
        { success: false, error: 'INVALID_CREDENTIALS' },
        { status: 401 }
      );
    }

    const response = NextResponse.json({
      success: true,
      user: result.user,
      customToken: result.customToken,
    });

    // Set secure HTTP-only user identity cookie for lightweight SSR role checks
    response.cookies.set('user_role', result.user!.role, {
      httpOnly: false, // Accessible to client router for instant client-side role guards
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24 * 7, // 7 days
    });

    response.cookies.set('user_uid', result.user!.uid, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24 * 7,
    });

    return response;
  } catch (error) {
    console.error('Login error:', error);
    return NextResponse.json(
      { success: false, error: 'SERVER_ERROR' },
      { status: 500 }
    );
  }
}
