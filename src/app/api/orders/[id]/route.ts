import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { getServiceClient } from '@/lib/supabase';

function verifyToken(request: NextRequest): boolean {
  const auth = request.headers.get('Authorization')?.replace('Bearer ', '');
  if (!auth) return false;
  try {
    const decoded = Buffer.from(auth, 'base64').toString('utf-8');
    const [payload, signature] = decoded.split('.');
    const correctPassword = process.env.MERCHANT_PASSWORD;
    if (!correctPassword) return false;
    const expectedSig = crypto.createHmac('sha256', correctPassword).update(payload).digest('hex');
    if (signature !== expectedSig) return false;
    const { exp } = JSON.parse(payload);
    return Date.now() < exp;
  } catch {
    return false;
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const { status } = await request.json();

  const validStatuses = ['pending', 'delivering', 'completed', 'cancelled'];
  if (!validStatuses.includes(status)) {
    return NextResponse.json({ error: 'Invalid status' }, { status: 400 });
  }

  const isMerchant = verifyToken(request);
  if (status !== 'cancelled' && !isMerchant) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const serviceClient = getServiceClient();
  const { data, error } = await serviceClient
    .from('orders')
    .update({ status, updated_at: new Date().toISOString() })
    .eq('id', id)
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ success: true, data });
}
