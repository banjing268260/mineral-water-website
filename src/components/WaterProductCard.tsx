'use client';

import { WaterProduct } from '@/lib/types';
import { formatPrice } from '@/lib/utils';

interface Props {
  product: WaterProduct;
  quantity: number;
  selected: boolean;
  onSelect: (product: WaterProduct) => void;
  onQuantityChange: (delta: number) => void;
}

export default function WaterProductCard({ product, quantity, selected, onSelect, onQuantityChange }: Props) {
  return (
    <div
      onClick={() => onSelect(product)}
      className={`relative bg-white rounded-xl border-2 p-4 cursor-pointer transition-all ${
        selected ? 'border-sky-500 shadow-md shadow-sky-100' : 'border-slate-100 hover:border-sky-200'
      }`}
    >
      {selected && (
        <div className="absolute top-2 right-2 w-5 h-5 bg-sky-500 rounded-full flex items-center justify-center">
          <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
          </svg>
        </div>
      )}
      <div className="flex items-center gap-3">
        <div className="w-16 h-16 flex-shrink-0 rounded-lg overflow-hidden bg-gray-100">
          <img
            src={product.image}
            alt={product.name}
            className="w-full h-full object-cover"
          />
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="font-semibold text-slate-800">{product.name}</h3>
          <p className="text-xs text-slate-400 mt-0.5">{product.spec} · {product.description}</p>
          <p className="text-sky-600 font-bold mt-1">{formatPrice(product.price)}<span className="text-xs text-slate-400 font-normal">/{product.unit}</span></p>
        </div>
      </div>
      {selected && (
        <div className="mt-3 flex items-center justify-between bg-sky-50 rounded-lg px-3 py-2">
          <span className="text-sm text-slate-600">数量</span>
          <div className="flex items-center gap-3">
            <button
              onClick={(e) => { e.stopPropagation(); onQuantityChange(-1); }}
              disabled={quantity <= 1}
              className="w-8 h-8 rounded-full bg-white border border-slate-200 flex items-center justify-center text-slate-600 disabled:opacity-30 disabled:cursor-not-allowed hover:bg-slate-50 transition"
            >-</button>
            <span className="text-lg font-bold text-slate-800 w-6 text-center">{quantity}</span>
            <button
              onClick={(e) => { e.stopPropagation(); onQuantityChange(1); }}
              disabled={quantity >= 99}
              className="w-8 h-8 rounded-full bg-white border border-slate-200 flex items-center justify-center text-slate-600 disabled:opacity-30 disabled:cursor-not-allowed hover:bg-slate-50 transition"
            >+</button>
          </div>
        </div>
      )}
    </div>
  );
}
