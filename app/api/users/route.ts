import { NextRequest, NextResponse } from 'next/server';
import { hashPassword, requireApiUser } from '@/lib/auth';
import { connectDB } from '@/lib/mongodb';
import User from '@/models/User';

function validUsername(value: unknown): value is string {
  return typeof value === 'string' && /^[a-z0-9._-]{3,32}$/i.test(value);
}

function validPassword(value: unknown): value is string {
  return typeof value === 'string' && value.length >= 12 && value.length <= 128;
}

export async function GET() {
  const auth = await requireApiUser(['doctor']);
  if (auth instanceof NextResponse) return auth;

  try {
    await connectDB();
    const receptionists = await User.find({ role: 'receptionist' })
      .select('username displayName createdAt')
      .sort({ username: 1 })
      .lean();
    return NextResponse.json(
      receptionists.map((user) => ({
        id: user._id.toString(),
        username: user.username,
        displayName: user.displayName,
        createdAt: user.createdAt,
      }))
    );
  } catch (error) {
    console.error('GET /api/users error:', error);
    return NextResponse.json(
      { error: 'Failed to load receptionist accounts.' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  const auth = await requireApiUser(['doctor']);
  if (auth instanceof NextResponse) return auth;

  try {
    const body = await request.json();
    const username = typeof body.username === 'string' ? body.username.trim().toLowerCase() : '';
    const displayName = typeof body.displayName === 'string' ? body.displayName.trim() : '';
    if (!validUsername(username) || displayName.length < 2 || displayName.length > 80) {
      return NextResponse.json(
        { error: 'Provide a valid username and a display name between 2 and 80 characters.' },
        { status: 400 }
      );
    }
    if (!validPassword(body.password)) {
      return NextResponse.json(
        { error: 'Password must be between 12 and 128 characters.' },
        { status: 400 }
      );
    }

    await connectDB();
    const { hash, salt } = await hashPassword(body.password);
    const receptionist = await User.create({
      username,
      displayName,
      role: 'receptionist',
      passwordHash: hash,
      passwordSalt: salt,
    });
    return NextResponse.json(
      {
        id: receptionist._id.toString(),
        username: receptionist.username,
        displayName: receptionist.displayName,
      },
      { status: 201 }
    );
  } catch (error) {
    if (error instanceof Error && 'code' in error && error.code === 11000) {
      return NextResponse.json({ error: 'That username is already in use.' }, { status: 409 });
    }
    console.error('POST /api/users error:', error);
    return NextResponse.json(
      { error: 'Failed to create receptionist account.' },
      { status: 500 }
    );
  }
}
