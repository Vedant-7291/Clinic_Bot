import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { scrypt as scryptCallback, randomBytes, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { connectDB } from '@/lib/mongodb';
import User, { IUser, UserRole } from '@/models/User';
import {
  createSessionToken,
  SESSION_COOKIE,
  SESSION_DURATION_SECONDS,
  SessionPayload,
  verifySessionToken,
} from '@/lib/session-token';

const scrypt = promisify(scryptCallback);
const PASSWORD_LENGTH = 64;

export interface AuthenticatedUser {
  id: string;
  username: string;
  displayName: string;
  role: UserRole;
  sessionVersion: number;
}

export async function hashPassword(password: string, salt = randomBytes(16).toString('hex')) {
  const hash = (await scrypt(password, salt, PASSWORD_LENGTH)) as Buffer;
  return { hash: hash.toString('hex'), salt };
}

export async function verifyPassword(password: string, hash: string, salt: string) {
  const computed = (await scrypt(password, salt, PASSWORD_LENGTH)) as Buffer;
  const stored = Buffer.from(hash, 'hex');
  return stored.length === computed.length && timingSafeEqual(stored, computed);
}

function readBootstrapAccount(
  prefix: 'DOCTOR' | 'RECEPTIONIST',
  role: UserRole
) {
  const username = process.env[`${prefix}_USERNAME`]?.trim().toLowerCase();
  const password = process.env[`${prefix}_PASSWORD`];
  if (!username || !password || password.length < 12) {
    throw new Error(
      `${prefix}_USERNAME and ${prefix}_PASSWORD (at least 12 characters) must be configured.`
    );
  }
  return { username, password, role };
}

export async function ensureBootstrapAccounts() {
  await connectDB();
  if (await User.countDocuments()) return;

  const doctor = readBootstrapAccount('DOCTOR', 'doctor');
  const receptionist = readBootstrapAccount('RECEPTIONIST', 'receptionist');
  if (doctor.username === receptionist.username) {
    throw new Error('Doctor and receptionist usernames must be different.');
  }

  for (const [account, displayName] of [
    [doctor, 'Doctor'],
    [receptionist, 'Receptionist'],
  ] as const) {
    const { hash, salt } = await hashPassword(account.password);
    try {
      await User.updateOne(
        { username: account.username },
        {
          $setOnInsert: {
            username: account.username,
            displayName,
            role: account.role,
            passwordHash: hash,
            passwordSalt: salt,
            sessionVersion: 0,
          },
        },
        { upsert: true }
      );
    } catch (error) {
      if (!(error instanceof Error) || !('code' in error) || error.code !== 11000) {
        throw error;
      }
      if (!(await User.exists({ username: account.username }))) throw error;
    }
  }
}

export async function getAuthenticatedUser(): Promise<AuthenticatedUser | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const payload = verifySessionToken(token);
  if (!payload) return null;

  await connectDB();
  const user = await User.findById(payload.sub)
    .select('username displayName role sessionVersion')
    .lean();
  if (
    !user ||
    user.role !== payload.role ||
    user.sessionVersion !== payload.version
  ) {
    return null;
  }
  return {
    id: user._id.toString(),
    username: user.username,
    displayName: user.displayName,
    role: user.role,
    sessionVersion: user.sessionVersion,
  };
}

export async function requireApiUser(roles?: UserRole[]) {
  const user = await getAuthenticatedUser();
  if (!user) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }
  if (roles && !roles.includes(user.role)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }
  return user;
}

export function setSessionCookie(response: NextResponse, user: IUser) {
  const payload: SessionPayload = {
    sub: user._id.toString(),
    username: user.username,
    role: user.role,
    version: user.sessionVersion,
    exp: Math.floor(Date.now() / 1000) + SESSION_DURATION_SECONDS,
  };
  response.cookies.set(SESSION_COOKIE, createSessionToken(payload), {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: SESSION_DURATION_SECONDS,
  });
}
