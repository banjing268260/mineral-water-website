'use client';

import { ORDER_STATUS_MAP } from '@/lib/constants';
import { OrderStatus } from '@/lib/types';

const statusStyles: Record<OrderStatus, string> = {
  pending: 'bg-amber-100 text-amber-700',
  delivering: 'bg-sky-100 text-sky-700',
  completed: 'bg-emerald-100 text-emerald-700',
  cancelled: 'bg-red-100 text-red-500',
};

export default function StatusBadge({ status }: { status: OrderStatus }) {
  return (
    <span className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-medium ${statusStyles[status]}`}>
      {ORDER_STATUS_MAP[status]}
    </span>
  );
}
