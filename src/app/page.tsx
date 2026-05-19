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
          <div key={p.id} className="bg-white rounded-xl border border-slate-100 p-4 flex items-center gap-3">
            <div className="w-14 h-14 bg-sky-100 rounded-xl flex items-center justify-center text-2xl shrink-0">🪣</div>
            <div className="flex-1 min-w-0">
              <h3 className="font-semibold text-slate-800">{p.name}</h3>
              <p className="text-xs text-slate-400">{p.spec} · {p.description}</p>
            </div>
            <p className="text-lg font-bold text-sky-600">{formatPrice(p.price)}<span className="text-xs text-slate-400 font-normal">/桶</span></p>
          </div>
        ))}
      </div>

      {/* CTA */}
      <Link
        href="/new-order"
        className="mt-8 block w-full py-4 bg-sky-500 text-white text-center text-lg font-semibold rounded-2xl hover:bg-sky-600 transition shadow-lg shadow-sky-200"
      >立即预约送水</Link>

      {/* 配送说明 */}
      <div className="mt-8 bg-white rounded-xl border border-slate-100 p-4">
        <h3 className="font-semibold text-slate-800 text-sm">配送说明</h3>
        <ul className="mt-2 space-y-1.5 text-xs text-slate-500">
          <li>🕐 配送时段：08:00 - 20:00，每 2 小时一个时段</li>
          <li>📅 可预约未来 7 天内的配送</li>
          <li>📍 目前服务范围：北京市各区</li>
          <li>💳 货到付款，支持现金/微信/支付宝</li>
        </ul>
      </div>
    </div>
  );
}
