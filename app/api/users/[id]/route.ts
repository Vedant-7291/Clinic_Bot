import { NextRequest, NextResponse } from 'next/server';
import { hashPassword, requireApiUser } from '@/lib/auth';
import { connectDB } from '@/lib/mongodb';
import User from '@/models/User';

function validUsername(value: unknown): value is string {
  return typeof value === 'string' && /^[a-z0-9._-]{3,32}$/i.test(value);
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiUser(['doctor']);
  if (auth instanceof NextResponse) return auth;

  try {
    const { id } = await params;
    const body = await request.json();
    const updates: Record<string, unknown> = {};

    if (body.username !== undefined) {
      const username = typeof body.username === 'string' ? body.username.trim().toLowerCase() : '';
      if (!validUsername(username)) {
        return NextResponse.json({ error: 'Enter a valid username.' }, { status: 400 });
      }
      updates.username = username;
    }
    if (body.displayName !== undefined) {
      const displayName = typeof body.displayName === 'string' ? body.displayName.trim() : '';
      if (displayName.length < 2 || displayName.length > 80) {
        return NextResponse.json(
          { error: 'Display name must be between 2 and 80 characters.' },
          { status: 400 }
        );
      }
      updates.displayName = displayName;
    }
    if (body.password !== undefined) {
      if (typeof body.password !== 'string' || body.password.length < 12 || body.password.length > 128) {
        return NextResponse.json(
          { error: 'Password must be between 12 and 128 characters.' },
          { status: 400 }
        );
      }
      const { hash, salt } = await hashPassword(body.password);
      updates.passwordHash = hash;
      updates.passwordSalt = salt;
    }
    if (!Object.keys(updates).length) {
      return NextResponse.json({ error: 'No changes were provided.' }, { status: 400 });
    }
    await connectDB();
    const receptionist = await User.findOneAndUpdate(
      { _id: id, role: 'receptionist' },
      { $set: updates, $inc: { sessionVersion: 1 } },
      { new: true, runValidators: true }
    ).select('username displayName');
    if (!receptionist) {
      return NextResponse.json({ error: 'Receptionist not found.' }, { status: 404 });
    }
    return NextResponse.json({
      id: receptionist._id.toString(),
      username: receptionist.username,
      displayName: receptionist.displayName,
    });
  } catch (error) {
    if (error instanceof Error && 'code' in error && error.code === 11000) {
      return NextResponse.json({ error: 'That username is already in use.' }, { status: 409 });
    }
    console.error('PATCH /api/users/[id] error:', error);
    return NextResponse.json(
      { error: 'Failed to update receptionist account.' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiUser(['doctor']);
  if (auth instanceof NextResponse) return auth;

  try {
    const { id } = await params;
    await connectDB();
    const receptionist = await User.findOneAndDelete({
      _id: id,
      role: 'receptionist',
    });
    if (!receptionist) {
      return NextResponse.json({ error: 'Receptionist not found.' }, { status: 404 });
    }
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('DELETE /api/users/[id] error:', error);
    return NextResponse.json(
      { error: 'Failed to remove receptionist account.' },
      { status: 500 }
    );
  }
}
