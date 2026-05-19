'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { Order, OrderStatus } from '@/lib/types';
import { ORDER_STATUS_TABS } from '@/lib/constants';
import MerchantOrderCard from '@/components/MerchantOrderCard';

export default function MerchantDashboardPage() {
  const router = useRouter();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('pending');
  const [newOrderIds, setNewOrderIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    const token = sessionStorage.getItem('merchant_token');
    if (!token) { router.replace('/merchant/login'); }
  }, [router]);

  const loadOrders = useCallback(async () => {
    const { data } = await supabase
      .from('orders')
      .select('*')
      .gte('delivery_date', new Date().toISOString().slice(0, 10))
      .order('created_at', { ascending: false });
    if (data) {
      setOrders(data.map((o: any) => ({
        id: o.id, orderNo: o.order_no, customerName: o.customer_name,
        customerPhone: o.customer_phone, addressLabel: o.address_label,
        district: o.district, addressDetail: o.address_detail,
        productName: o.product_name, productSpec: o.product_spec,
        quantity: o.quantity, price: o.price, totalAmount: o.total_amount,
        deliveryDate: o.delivery_date, deliveryTimeSlot: o.delivery_time_slot,
        status: o.status, remark: o.remark, createdAt: o.created_at, updatedAt: o.updated_at,
      })));
    }
    setLoading(false);
  }, []);

  useEffect(() => { loadOrders(); }, [loadOrders]);

  useEffect(() => {
    const channel = supabase
      .channel('orders-channel')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'orders' }, (payload) => {
        const o = payload.new as any;
        const newOrder: Order = {
          id: o.id, orderNo: o.order_no, customerName: o.customer_name,
          customerPhone: o.customer_phone, addressLabel: o.address_label,
          district: o.district, addressDetail: o.address_detail,
          productName: o.product_name, productSpec: o.product_spec,
          quantity: o.quantity, price: o.price, totalAmount: o.total_amount,
          deliveryDate: o.delivery_date, deliveryTimeSlot: o.delivery_time_slot,
          status: o.status, remark: o.remark, createdAt: o.created_at, updatedAt: o.updated_at,
        };
        setOrders((prev) => [newOrder, ...prev]);
        setNewOrderIds((prev) => new Set(prev).add(newOrder.id));
        setTimeout(() => setNewOrderIds((prev) => {
          const next = new Set(prev);
          next.delete(newOrder.id);
          return next;
        }), 5000);
      })
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'orders' }, (payload) => {
        const updated = payload.new as any;
        setOrders((prev) => prev.map((o) => o.id === updated.id ? {
          ...o, status: updated.status, updatedAt: updated.updated_at,
        } : o));
      })
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, []);

  const handleStatusChange = async (orderId: string, newStatus: OrderStatus) => {
    const token = sessionStorage.getItem('merchant_token');
    const res = await fetch(`/api/orders/${orderId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
      body: JSON.stringify({ status: newStatus }),
    });
    if (res.ok) {
      setOrders((prev) => prev.map((o) => o.id === orderId ? { ...o, status: newStatus } : o));
    }
  };

  const handleLogout = () => {
    sessionStorage.removeItem('merchant_token');
    router.replace('/merchant/login');
  };

  const filtered = activeTab === 'all' ? orders : orders.filter((o) => o.status === activeTab);

  if (loading) {
    return <div className="min-h-[70vh] flex items-center justify-center"><p className="text-slate-400">加载中...</p></div>;
  }

  return (
    <div>
      <div className="flex items-center justify-between py-4">
        <h1 className="text-xl font-bold text-slate-800">订单管理</h1>
        <button onClick={handleLogout} className="text-xs text-slate-400 hover:text-red-500 transition">退出登录</button>
      </div>

      <div className="grid grid-cols-4 gap-2 mb-4">
        {ORDER_STATUS_TABS.filter((t) => t.key !== 'all').map((tab) => {
          const count = orders.filter((o) => o.status === tab.key).length;
          return (
            <div key={tab.key} className="bg-white rounded-xl border border-slate-100 p-3 text-center">
              <div className="text-lg font-bold text-slate-800">{count}</div>
              <div className="text-xs text-slate-400">{tab.label}</div>
            </div>
          );
        })}
      </div>

      <div className="flex gap-1 overflow-x-auto pb-2">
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
            <p className="text-slate-400 text-sm">暂无此状态的订单</p>
          </div>
        ) : (
          filtered.map((o) => (
            <MerchantOrderCard
              key={o.id}
              order={o}
              isNew={newOrderIds.has(o.id)}
              onStatusChange={handleStatusChange}
            />
          ))
        )}
      </div>
    </div>
  );
}
