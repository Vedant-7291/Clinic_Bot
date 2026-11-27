import { NextRequest, NextResponse } from 'next/server';
import { ensureBootstrapAccounts, setSessionCookie, verifyPassword } from '@/lib/auth';
import { connectDB } from '@/lib/mongodb';
import User from '@/models/User';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const username =
      typeof body.username === 'string' ? body.username.trim().toLowerCase() : '';
    const password = typeof body.password === 'string' ? body.password : '';
    if (!username || !password) {
      return NextResponse.json(
        { error: 'Username and password are required.' },
        { status: 400 }
      );
    }

    await ensureBootstrapAccounts();
    await connectDB();
    const user = await User.findOne({ username })
      .select('+passwordHash +passwordSalt')
      .exec();
    if (
      !user ||
      !(await verifyPassword(password, user.passwordHash, user.passwordSalt))
    ) {
      return NextResponse.json(
        { error: 'Invalid username or password.' },
        { status: 401 }
      );
    }

    const response = NextResponse.json({
      user: {
        username: user.username,
        displayName: user.displayName,
        role: user.role,
      },
      redirectTo: user.role === 'doctor' ? '/' : '/receptionist',
    });
    setSessionCookie(response, user);
    return response;
  } catch (error) {
    console.error('POST /api/auth/login error:', error);
    return NextResponse.json(
      { error: 'Unable to sign in. Check the server configuration and MongoDB connection.' },
      { status: 500 }
    );
  }
}
