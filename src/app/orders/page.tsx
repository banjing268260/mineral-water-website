'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { Order, OrderStatus } from '@/lib/types';
import { ORDER_STATUS_TABS } from '@/lib/constants';
import PhoneSearch from '@/components/PhoneSearch';
import OrderCard from '@/components/OrderCard';
import ConfirmDialog from '@/components/ConfirmDialog';

export default function OrdersPage() {
  const router = useRouter();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(false);
  const [phone, setPhone] = useState('');
  const [activeTab, setActiveTab] = useState('all');
  const [cancelTarget, setCancelTarget] = useState<Order | null>(null);
  const [cancelling, setCancelling] = useState(false);

  const mapOrder = (o: any): Order => ({
    id: o.id, orderNo: o.order_no, customerName: o.customer_name,
    customerPhone: o.customer_phone, addressLabel: o.address_label,
    district: o.district, addressDetail: o.address_detail,
    productName: o.product_name, productSpec: o.product_spec,
    quantity: o.quantity, price: o.price, totalAmount: o.total_amount,
    deliveryDate: o.delivery_date, deliveryTimeSlot: o.delivery_time_slot,
    status: o.status, remark: o.remark, createdAt: o.created_at, updatedAt: o.updated_at,
  });

  const searchOrders = async (p: string) => {
    setPhone(p);
    setLoading(true);
    const { data } = await supabase
      .from('orders')
      .select('*')
      .eq('customer_phone', p)
      .order('created_at', { ascending: false });
    if (data) {
      setOrders(data.map(mapOrder));
    }
    setLoading(false);
  };

  const handleCancel = async () => {
    if (!cancelTarget) return;
    setCancelling(true);
    await fetch(`/api/orders/${cancelTarget.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'cancelled' as OrderStatus }),
    });
    setOrders((prev) => prev.map((o) => o.id === cancelTarget.id ? { ...o, status: 'cancelled' as OrderStatus } : o));
    setCancelling(false);
    setCancelTarget(null);
  };

  const handleReorder = () => {
    router.push('/new-order');
  };

  const filtered = activeTab === 'all' ? orders : orders.filter((o) => o.status === activeTab);

  return (
    <div>
      <h1 className="text-xl font-bold text-slate-800 py-4">我的订单</h1>
      <PhoneSearch onSearch={searchOrders} loading={loading} />

      {phone && !loading && (
        <>
          <div className="mt-4 flex gap-1 overflow-x-auto pb-2">
            {ORDER_STATUS_TABS.map((tab) => (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key)}
                className={`px-3 py-1.5 rounded-full text-xs whitespace-nowrap transition ${
                  activeTab === tab.key ? 'bg-sky-500 text-white' : 'bg-white text-slate-500 border border-slate-100'
                }`}
              >{tab.label}</button>
            ))}
          </div>

          <div className="mt-3 space-y-3">
            {filtered.length === 0 ? (
              <div className="text-center py-12">
                <div className="text-5xl mb-3">📋</div>
                <p className="text-slate-400 text-sm">暂无订单</p>
              </div>
            ) : (
              filtered.map((o) => (
                <OrderCard
                  key={o.id}
                  order={o}
                  onCancel={o.status === 'pending' ? setCancelTarget : undefined}
                  onReorder={o.status === 'completed' || o.status === 'cancelled' ? handleReorder : undefined}
                />
              ))
            )}
          </div>
        </>
      )}

      {!phone && !loading && (
        <div className="text-center py-12">
          <div className="text-6xl mb-4">📦</div>
          <p className="text-slate-400 text-sm">输入手机号查看您的订单</p>
        </div>
      )}

      <ConfirmDialog
        open={!!cancelTarget}
        title="取消订单"
        message={`确认取消订单 ${cancelTarget?.orderNo}？此操作不可撤销。`}
        confirmText="确认取消"
        danger
        onConfirm={handleCancel}
        onCancel={() => setCancelTarget(null)}
      />
    </div>
  );
}
