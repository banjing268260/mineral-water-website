'use client';

import { useState } from 'react';
import { isPhoneValid } from '@/lib/utils';

interface Props {
  onSearch: (phone: string) => void;
  loading: boolean;
}

export default function PhoneSearch({ onSearch, loading }: Props) {
  const [phone, setPhone] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isPhoneValid(phone)) {
      setError('请输入正确的11位手机号码');
      return;
    }
    setError('');
    onSearch(phone);
  };

  return (
    <form onSubmit={handleSubmit} className="flex gap-2">
      <div className="flex-1">
        <input
          type="tel"
          value={phone}
          onChange={(e) => { setPhone(e.target.value); setError(''); }}
          placeholder="输入手机号查询订单"
          maxLength={11}
          className="w-full px-4 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-sky-500/30 transition"
        />
        {error && <p className="mt-1 text-xs text-red-500">{error}</p>}
      </div>
      <button
        type="submit"
        disabled={loading}
        className="px-5 py-2.5 bg-sky-500 text-white rounded-xl text-sm font-medium hover:bg-sky-600 disabled:opacity-50 transition"
      >{loading ? '查询中...' : '查询'}</button>
    </form>
  );
}
