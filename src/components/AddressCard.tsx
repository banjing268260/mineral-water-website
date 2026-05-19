'use client';

import { Address } from '@/lib/types';

interface Props {
  address: Address;
  selected?: boolean;
  onSelect?: () => void;
  onEdit?: () => void;
  onDelete?: () => void;
  showActions?: boolean;
}

export default function AddressCard({ address, selected, onSelect, onEdit, onDelete, showActions = true }: Props) {
  return (
    <div
      onClick={onSelect}
      className={`bg-white rounded-xl border-2 p-4 transition-all ${
        selected ? 'border-sky-500 shadow-sm' : 'border-slate-100'
      } ${onSelect ? 'cursor-pointer hover:border-sky-200' : ''}`}
    >
      <div className="flex items-start justify-between">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-slate-800">{address.name}</span>
            <span className="text-sm text-slate-400">{address.phone}</span>
            <span className="px-2 py-0.5 text-xs bg-sky-100 text-sky-600 rounded-full">{address.label}</span>
            {address.isDefault && <span className="px-2 py-0.5 text-xs bg-amber-100 text-amber-600 rounded-full">默认</span>}
          </div>
          <p className="text-sm text-slate-500 mt-1">{address.district} · {address.addressDetail}</p>
        </div>
        {selected && (
          <div className="w-5 h-5 bg-sky-500 rounded-full flex items-center justify-center shrink-0 ml-3">
            <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" /></svg>
          </div>
        )}
      </div>
      {showActions && onEdit && onDelete && (
        <div className="mt-3 pt-3 border-t border-slate-50 flex gap-2">
          <button onClick={(e) => { e.stopPropagation(); onEdit(); }} className="text-xs text-sky-500 hover:text-sky-600 transition px-2">编辑</button>
          <button onClick={(e) => { e.stopPropagation(); onDelete(); }} className="text-xs text-slate-400 hover:text-red-500 transition px-2">删除</button>
        </div>
      )}
    </div>
  );
}
