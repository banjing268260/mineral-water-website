'use client';

import { useState } from 'react';
import { supabase } from '@/lib/supabase';
import { Address, NewAddressForm } from '@/lib/types';
import { isPhoneValid } from '@/lib/utils';
import AddressCard from '@/components/AddressCard';
import AddressForm from '@/components/AddressForm';
import ConfirmDialog from '@/components/ConfirmDialog';

export default function AddressesPage() {
  const [phone, setPhone] = useState('');
  const [phoneInput, setPhoneInput] = useState('');
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [loading, setLoading] = useState(false);

  const [showForm, setShowForm] = useState(false);
  const [editingAddress, setEditingAddress] = useState<Address | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Address | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const loadAddresses = async (p: string) => {
    setLoading(true);
    const { data } = await supabase
      .from('addresses')
      .select('*')
      .eq('phone', p)
      .order('is_default', { ascending: false })
      .order('created_at', { ascending: false });
    if (data) {
      setAddresses(data.map((a: any) => ({
        id: a.id, phone: a.phone, name: a.name,
        district: a.district, addressDetail: a.address_detail,
        label: a.label, isDefault: a.is_default, createdAt: a.created_at,
      })));
    }
    setLoading(false);
  };

  const handleSearch = () => {
    if (!isPhoneValid(phoneInput)) { setErrors({ phone: '请输入正确的手机号' }); return; }
    setErrors({});
    setPhone(phoneInput);
    loadAddresses(phoneInput);
  };

  const handleSave = async (form: NewAddressForm) => {
    const errs: Record<string, string> = {};
    if (!form.name.trim()) errs.name = '请输入收货人姓名';
    if (!isPhoneValid(form.phone)) errs.phone = '请输入正确的手机号';
    if (!form.addressDetail.trim()) errs.addressDetail = '请输入详细地址';
    if (Object.keys(errs).length > 0) { setErrors(errs); return; }
    setErrors({});

    if (editingAddress) {
      const { data } = await supabase.from('addresses').update({
        name: form.name, phone: form.phone, district: form.district,
        address_detail: form.addressDetail, label: form.label,
      }).eq('id', editingAddress.id).select().single();
      if (data) {
        setAddresses((prev) => prev.map((a) => a.id === editingAddress.id ? {
          ...a, name: data.name, phone: data.phone, district: data.district,
          addressDetail: data.address_detail, label: data.label,
        } : a));
      }
      setEditingAddress(null);
    } else {
      const { data } = await supabase.from('addresses').insert({
        phone, name: form.name, district: form.district,
        address_detail: form.addressDetail, label: form.label,
        is_default: addresses.length === 0,
      }).select().single();
      if (data) {
        setAddresses((prev) => [{
          id: data.id, phone: data.phone, name: data.name,
          district: data.district, addressDetail: data.address_detail,
          label: data.label, isDefault: data.is_default, createdAt: data.created_at,
        }, ...prev]);
      }
    }
    setShowForm(false);
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    await supabase.from('addresses').delete().eq('id', deleteTarget.id);
    setAddresses((prev) => prev.filter((a) => a.id !== deleteTarget.id));
    setDeleteTarget(null);
  };

  return (
    <div>
      <div className="flex items-center justify-between py-4">
        <h1 className="text-xl font-bold text-slate-800">常用地址</h1>
        {phone && (
          <button
            onClick={() => { setEditingAddress(null); setShowForm(!showForm); }}
            className="px-4 py-2 bg-sky-500 text-white rounded-xl text-sm hover:bg-sky-600 transition"
          >+ 新增地址</button>
        )}
      </div>

      {!phone && (
        <div className="flex gap-2">
          <input type="tel" value={phoneInput} onChange={(e) => setPhoneInput(e.target.value)} placeholder="输入手机号管理地址" maxLength={11}
            className="flex-1 px-4 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-sky-500/30" />
          <button onClick={handleSearch} className="px-5 py-2.5 bg-sky-500 text-white rounded-xl text-sm font-medium hover:bg-sky-600 transition">查询</button>
        </div>
      )}

      {errors.phone && <p className="mt-1 text-xs text-red-500">{errors.phone}</p>}

      {showForm && (
        <div className="mt-4">
          <AddressForm
            initial={editingAddress ? { name: editingAddress.name, phone: editingAddress.phone, district: editingAddress.district, addressDetail: editingAddress.addressDetail, label: editingAddress.label } : undefined}
            onSubmit={handleSave}
            onCancel={() => { setShowForm(false); setEditingAddress(null); }}
            errors={errors}
          />
        </div>
      )}

      {phone && !loading && (
        <div className="mt-4 space-y-2">
          {addresses.length === 0 && !showForm ? (
            <div className="text-center py-12">
              <div className="text-5xl mb-3">📍</div>
              <p className="text-slate-400 text-sm">暂无常用地址</p>
              <button onClick={() => setShowForm(true)} className="mt-3 text-sky-500 text-sm hover:text-sky-600">去添加地址</button>
            </div>
          ) : (
            addresses.map((a) => (
              <AddressCard
                key={a.id}
                address={a}
                onEdit={() => { setEditingAddress(a); setShowForm(true); }}
                onDelete={() => setDeleteTarget(a)}
              />
            ))
          )}
        </div>
      )}

      <ConfirmDialog
        open={!!deleteTarget}
        title="删除地址"
        message="确认删除该常用地址？"
        confirmText="确认删除"
        danger
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
