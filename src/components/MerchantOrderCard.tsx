'use client';

import { useState } from 'react';
import { Order, OrderStatus } from '@/lib/types';
import { formatDate, formatPrice } from '@/lib/utils';
import StatusBadge from './StatusBadge';

interface Props {
  order: Order;
  isNew: boolean;
  onStatusChange: (orderId: string, newStatus: OrderStatus) => void;
}

const NEXT_STATUS_MAP: Record<OrderStatus, { status: OrderStatus; label: string }[]> = {
  pending: [
    { status: 'delivering', label: '开始配送' },
    { status: 'cancelled', label: '取消订单' },
  ],
  delivering: [
    { status: 'completed', label: '完成配送' },
  ],
  completed: [],
  cancelled: [],
};

export default function MerchantOrderCard({ order, isNew, onStatusChange }: Props) {
  const [loading, setLoading] = useState(false);

  const actions = NEXT_STATUS_MAP[order.status] || [];

  const handleStatusChange = async (newStatus: OrderStatus) => {
    setLoading(true);
    await onStatusChange(order.id, newStatus);
    setLoading(false);
  };

  return (
    <div className={`bg-white rounded-xl border p-4 transition-all ${isNew ? 'border-sky-400 shadow-md shadow-sky-100 animate-pulse' : 'border-slate-100'}`}>
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs text-slate-400">{order.orderNo}</span>
        <StatusBadge status={order.status} />
      </div>
      <div className="flex items-center gap-3">
        <div className="flex-1 min-w-0">
          <p className="font-semibold text-slate-800">{order.productName} × {order.quantity}桶</p>
          <p className="text-xs text-slate-400 mt-0.5">{order.productSpec}</p>
        </div>
        <p className="text-lg font-bold text-sky-600">{formatPrice(order.totalAmount)}</p>
      </div>
      <div className="mt-3 pt-3 border-t border-slate-50 text-xs text-slate-500 space-y-1">
        <p>📅 {formatDate(order.deliveryDate)} · 🕐 {order.deliveryTimeSlot}</p>
        <p>📍 {order.district} · {order.addressDetail}</p>
        <p>👤 {order.customerName} · 📞 {order.customerPhone}</p>
        <p>🏷️ {order.addressLabel}</p>
        {order.remark && <p>📝 {order.remark}</p>}
      </div>
      {actions.length > 0 && (
        <div className="mt-3 pt-3 border-t border-slate-50 flex gap-2 flex-wrap">
          {actions.map((action) => (
            <button
              key={action.status}
              disabled={loading}
              onClick={() => handleStatusChange(action.status)}
              className={`px-4 py-1.5 rounded-lg text-xs font-medium transition disabled:opacity-50 ${
                action.status === 'cancelled'
                  ? 'bg-red-50 text-red-500 hover:bg-red-100'
                  : 'bg-sky-50 text-sky-600 hover:bg-sky-100'
              }`}
            >{action.label}</button>
          ))}
        </div>
      )}
    </div>
  );
}
