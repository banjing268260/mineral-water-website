'use client';

import { useState } from 'react';
import { ADDRESS_LABELS, DISTRICTS } from '@/lib/constants';
import { NewAddressForm } from '@/lib/types';

interface Props {
  initial?: Partial<NewAddressForm>;
  onSubmit: (data: NewAddressForm) => void;
  onCancel: () => void;
  errors: Record<string, string>;
}

export default function AddressForm({ initial, onSubmit, onCancel, errors }: Props) {
  const [form, setForm] = useState<NewAddressForm>({
    name: initial?.name || '',
    phone: initial?.phone || '',
    district: initial?.district || DISTRICTS[0],
    addressDetail: initial?.addressDetail || '',
    label: initial?.label || ADDRESS_LABELS[0],
  });

  const update = (field: keyof NewAddressForm, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit(form);
  };

  const fieldClass = (field: string) =>
    `w-full px-3 py-2.5 border rounded-lg text-sm transition focus:outline-none focus:ring-2 focus:ring-sky-500/30 ${
      errors[field] ? 'border-red-400 bg-red-50' : 'border-slate-200 bg-white'
    }`;

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="block text-sm font-medium text-slate-700 mb-1">收货人</label>
        <input type="text" value={form.name} onChange={(e) => update('name', e.target.value)} placeholder="请输入收货人姓名" className={fieldClass('name')} />
        {errors.name && <p className="mt-1 text-xs text-red-500">{errors.name}</p>}
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-700 mb-1">手机号码</label>
        <input type="tel" value={form.phone} onChange={(e) => update('phone', e.target.value)} placeholder="请输入11位手机号码" maxLength={11} className={fieldClass('phone')} />
        {errors.phone && <p className="mt-1 text-xs text-red-500">{errors.phone}</p>}
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-700 mb-1">区域</label>
        <select value={form.district} onChange={(e) => update('district', e.target.value)} className={fieldClass('district')}>
          {DISTRICTS.map((d) => <option key={d} value={d}>{d}</option>)}
        </select>
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-700 mb-1">详细地址</label>
        <input type="text" value={form.addressDetail} onChange={(e) => update('addressDetail', e.target.value)} placeholder="如：XX路XX号XX小区3栋201" className={fieldClass('addressDetail')} />
        {errors.addressDetail && <p className="mt-1 text-xs text-red-500">{errors.addressDetail}</p>}
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-700 mb-1">地址标签</label>
        <div className="flex gap-2">
          {ADDRESS_LABELS.map((l) => (
            <button
              key={l}
              type="button"
              onClick={() => update('label', l)}
              className={`px-4 py-2 rounded-lg text-sm transition ${
                form.label === l ? 'bg-sky-500 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >{l}</button>
          ))}
        </div>
      </div>

      <div className="flex gap-3 pt-2">
        <button type="button" onClick={onCancel} className="flex-1 py-3 text-sm bg-slate-100 text-slate-600 rounded-xl hover:bg-slate-200 transition">取消</button>
        <button type="submit" className="flex-1 py-3 text-sm bg-sky-500 text-white rounded-xl hover:bg-sky-600 transition font-medium">保存地址</button>
      </div>
    </form>
  );
}
