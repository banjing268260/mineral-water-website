'use client'; // 标记为客户端组件，支持浏览器事件

import Link from 'next/link';
import { WATER_PRODUCTS } from '@/lib/constants';
import { formatPrice } from '@/lib/utils';

export default function HomePage() {
  return (
    <div>
      {/* Hero */}
      <div className="text-center py-10">
        <div className="text-6xl mb-4">💧</div>
        <h1 className="text-2xl font-bold text-slate-800">预约送水</h1>
        <p className="mt-2 text-slate-500 text-sm">桶装水线上预约 · 配送到家 · 方便快捷</p>
      </div>

      {/* 水品列表 */}
      <div className="space-y-3">
        <h2 className="text-lg font-semibold text-slate-800">选择水品</h2>
        {WATER_PRODUCTS.map((p) => (
          <div key={p.id} className="bg-white rounded-xl border border-slate-100 p-4 flex items-center">
            {/* 图片渲染部分（已去掉onError） */}
            <div className="w-14 h-14 flex-shrink-0 rounded-lg overflow-hidden bg-gray-100 mr-4">
              <img
                src={p.image}
                alt={p.name}
                className="w-full h-full object-cover"
              />
            </div>

            <div className="flex-1 min-w-0">
              <h3 className="font-semibold text-slate-800">{p.name}</h3>
              <p className="text-xs text-slate-400">{p.spec} · {p.description}</p>
            </div>

            <p className="text-lg font-bold text-sky-600">{formatPrice(p.price)}<span className="text-xs text-slate-400">/{p.unit}</span></p>
          </div>
        ))}
      </div>

      {/* CTA */}
      <Link
        href="/new-order"
        className="mt-8 block w-full py-4 bg-sky-500 text-white text-center text-lg font-semibold rounded-xl"
      >
        立即预约
      </Link>
    </div>
  );
}