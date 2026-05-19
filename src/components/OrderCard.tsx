'use client';

import { Order } from '@/lib/types';
import { formatDate, formatPrice } from '@/lib/utils';
import StatusBadge from './StatusBadge';

interface Props {
  order: Order;
  onCancel?: (order: Order) => void;
  onReorder?: (order: Order) => void;
}

export default function OrderCard({ order, onCancel, onReorder }: Props) {
  return (
    <div className="bg-white rounded-xl border border-slate-100 p-4">
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs text-slate-400">{order.orderNo}</span>
        <StatusBadge status={order.status} />
      </div>
      <div className="flex items-center gap-3">
        <div className="w-12 h-12 bg-sky-100 rounded-xl flex items-center justify-center text-2xl shrink-0">🪣</div>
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
        {order.remark && <p>📝 {order.remark}</p>}
      </div>
      {order.status === 'pending' && onCancel && (
        <div className="mt-3 pt-3 border-t border-slate-50 flex gap-2">
          <button onClick={() => onCancel(order)} className="text-xs text-red-400 hover:text-red-500 transition px-2 py-1">取消订单</button>
        </div>
      )}
      {(order.status === 'completed' || order.status === 'cancelled') && onReorder && (
        <div className="mt-3 pt-3 border-t border-slate-50 flex gap-2">
          <button onClick={() => onReorder(order)} className="text-xs text-sky-500 hover:text-sky-600 transition px-2 py-1">重新下单</button>
        </div>
      )}
    </div>
  );
}
