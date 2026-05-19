'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

export default function Navbar() {
  const pathname = usePathname();
  const isMerchant = pathname.startsWith('/merchant');

  return (
    <nav className="sticky top-0 z-40 bg-white/80 backdrop-blur border-b border-slate-100">
      <div className="max-w-lg mx-auto px-4 h-14 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2">
          <span className="text-xl">💧</span>
          <span className="text-lg font-bold text-slate-800">预约送水</span>
        </Link>
        <div className="flex items-center gap-3 text-sm">
          {isMerchant ? (
            <Link href="/" className="text-slate-500 hover:text-sky-500 transition">客户端</Link>
          ) : (
            <>
              <Link href="/orders" className="text-slate-500 hover:text-sky-500 transition">我的订单</Link>
              <Link href="/addresses" className="text-slate-500 hover:text-sky-500 transition">地址管理</Link>
              <Link href="/merchant/login" className="text-slate-400 hover:text-slate-600 transition text-xs">商家入口</Link>
            </>
          )}
        </div>
      </div>
    </nav>
  );
}
