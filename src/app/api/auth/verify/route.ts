import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';

export async function POST(request: NextRequest) {
  const { password } = await request.json();
  const correctPassword = process.env.MERCHANT_PASSWORD;

  if (!correctPassword) {
    return NextResponse.json({ error: 'Server not configured' }, { status: 500 });
  }

  if (password !== correctPassword) {
    return NextResponse.json({ error: 'Invalid password' }, { status: 401 });
  }

  const payload = JSON.stringify({
    role: 'merchant',
    exp: Date.now() + 24 * 60 * 60 * 1000,
  });
  const signature = crypto
    .createHmac('sha256', correctPassword)
    .update(payload)
    .digest('hex');
  const token = Buffer.from(`${payload}.${signature}`).toString('base64');

  return NextResponse.json({ token });
}
