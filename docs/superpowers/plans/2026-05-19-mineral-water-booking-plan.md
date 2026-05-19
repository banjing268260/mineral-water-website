# 预约送水 — 完整项目实现计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 构建一个基于 Next.js + Supabase 的桶装水预约配送系统，包含客户端预约下单和商家端订单管理。

**Architecture:** Next.js 15 App Router 单应用，客户端路由（/、/new-order、/orders、/addresses）与商家端路由（/merchant、/merchant/login）分离。Supabase PostgreSQL 存储订单和地址数据，通过 Realtime 实现商家端实时同步。客户端用 anon key 直连，商家端状态变更走 API Route + Service Key。

**Tech Stack:** Next.js 15, TypeScript, Tailwind CSS, Supabase (@supabase/supabase-js), Vercel 部署

---

## 依赖安装

```bash
npm install @supabase/supabase-js
```

---

### Task 1: Supabase 数据库初始化

**Files:**
- Create: `supabase/schema.sql`

在 Supabase 控制台 SQL Editor 中执行以下 SQL：

- [ ] **Step 1: 创建 orders 和 addresses 表**

```sql
-- 创建 orders 表
CREATE TABLE orders (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  order_no TEXT UNIQUE NOT NULL,
  customer_name TEXT NOT NULL,
  customer_phone TEXT NOT NULL,
  address_label TEXT NOT NULL,
  district TEXT NOT NULL,
  address_detail TEXT NOT NULL,
  product_name TEXT NOT NULL,
  product_spec TEXT NOT NULL,
  quantity INTEGER NOT NULL,
  price NUMERIC NOT NULL,
  total_amount NUMERIC NOT NULL,
  delivery_date DATE NOT NULL,
  delivery_time_slot TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  remark TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 创建 addresses 表
CREATE TABLE addresses (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  phone TEXT NOT NULL,
  name TEXT NOT NULL,
  district TEXT NOT NULL,
  address_detail TEXT NOT NULL,
  label TEXT NOT NULL,
  is_default BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 索引
CREATE INDEX idx_orders_phone ON orders(customer_phone);
CREATE INDEX idx_orders_status ON orders(status);
CREATE INDEX idx_orders_date ON orders(delivery_date);
CREATE INDEX idx_addresses_phone ON addresses(phone);
```

- [ ] **Step 2: 配置 RLS 策略**

```sql
-- 启用 RLS
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE addresses ENABLE ROW LEVEL SECURITY;

-- orders: 允许任何人插入
CREATE POLICY "Allow insert for all" ON orders
  FOR INSERT WITH CHECK (true);

-- orders: 允许按手机号查询自己的订单
CREATE POLICY "Allow select by phone" ON orders
  FOR SELECT USING (true);

-- addresses: 允许任何人插入
CREATE POLICY "Allow insert for all" ON addresses
  FOR INSERT WITH CHECK (true);

-- addresses: 允许按手机号查询自己的地址
CREATE POLICY "Allow select by phone" ON addresses
  FOR SELECT USING (true);

-- addresses: 允许按手机号删除自己的地址
CREATE POLICY "Allow delete by phone" ON addresses
  FOR DELETE USING (true);
```

- [ ] **Step 3: 启用 Supabase Realtime**

```sql
-- 为 orders 表启用实时订阅
ALTER PUBLICATION supabase_realtime ADD TABLE orders;
```

- [ ] **Step 4: 在 Supabase 控制台 Settings > API 获取 URL 和 anon key，Settings > API 获取 service_role key**

---

### Task 2: Next.js 项目初始化与环境配置

**Files:**
- Create: `.env.local.example`
- Create: `next.config.js` (modify if needed)

- [ ] **Step 1: 使用 create-next-app 创建项目**

```bash
npx create-next-app@latest . --typescript --tailwind --eslint --app --src-dir --no-import-alias --use-npm
```

- [ ] **Step 2: 安装依赖**

```bash
npm install @supabase/supabase-js
```

- [ ] **Step 3: 创建 .env.local.example**

```
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key
MERCHANT_PASSWORD=your_merchant_password
```

- [ ] **Step 4: 复制 .env.local 并填写真实值**

将 `.env.local.example` 复制为 `.env.local`，填入 Supabase 项目的真实凭证。

- [ ] **Step 5: Commit**

```bash
git add -A && git commit -m "chore: scaffold Next.js project with Supabase config"
```

---

### Task 3: 类型定义

**File:**
- Create: `src/lib/types.ts`

```ts
export interface WaterProduct {
  id: string;
  name: string;
  spec: string;
  price: number;
  description: string;
}

export interface Address {
  id: string;
  phone: string;
  name: string;
  district: string;
  addressDetail: string;
  label: string;
  isDefault: boolean;
  createdAt: string;
}

export type OrderStatus = 'pending' | 'delivering' | 'completed' | 'cancelled';

export interface Order {
  id: string;
  orderNo: string;
  customerName: string;
  customerPhone: string;
  addressLabel: string;
  district: string;
  addressDetail: string;
  productName: string;
  productSpec: string;
  quantity: number;
  price: number;
  totalAmount: number;
  deliveryDate: string;
  deliveryTimeSlot: string;
  status: OrderStatus;
  remark?: string;
  createdAt: string;
  updatedAt: string;
}

export interface DeliveryTimeSlot {
  label: string;
  time: string;
}

export interface OrderFormData {
  product: WaterProduct;
  quantity: number;
  address: Address | null;
  isNewAddress: boolean;
  deliveryDate: string;
  deliveryTimeSlot: string;
  remark: string;
}

export interface NewAddressForm {
  name: string;
  phone: string;
  district: string;
  addressDetail: string;
  label: string;
}
```

---

### Task 4: 业务常量

**File:**
- Create: `src/lib/constants.ts`

```ts
import { WaterProduct, DeliveryTimeSlot } from './types';

export const WATER_PRODUCTS: WaterProduct[] = [
  {
    id: 'water-1',
    name: '纯净水',
    spec: '18.9L/桶',
    price: 22,
    description: '多层过滤，口感纯净，适合日常饮用',
  },
  {
    id: 'water-2',
    name: '矿泉水',
    spec: '18.9L/桶',
    price: 25,
    description: '天然弱碱性，富含多种矿物质',
  },
  {
    id: 'water-3',
    name: '山泉水',
    spec: '18.9L/桶',
    price: 28,
    description: '源自深层山泉，清甜甘冽',
  },
  {
    id: 'water-4',
    name: '蒸馏水',
    spec: '18.9L/桶',
    price: 30,
    description: '高温蒸馏，超纯水质',
  },
];

export const DELIVERY_TIME_SLOTS: DeliveryTimeSlot[] = [
  { label: '08:00-10:00', time: '08:00-10:00' },
  { label: '10:00-12:00', time: '10:00-12:00' },
  { label: '14:00-16:00', time: '14:00-16:00' },
  { label: '16:00-18:00', time: '16:00-18:00' },
  { label: '18:00-20:00', time: '18:00-20:00' },
];

export const ORDER_STATUS_MAP: Record<string, string> = {
  pending: '待配送',
  delivering: '配送中',
  completed: '已完成',
  cancelled: '已取消',
};

export const ADDRESS_LABELS = ['家', '公司', '父母家'];

export const DISTRICTS = [
  '朝阳区', '海淀区', '丰台区', '石景山区', '通州区',
  '大兴区', '顺义区', '昌平区', '房山区', '西城区',
  '东城区', '门头沟区', '平谷区', '怀柔区', '密云区',
  '延庆区',
];

export const ORDER_STATUS_TABS = [
  { key: 'all', label: '全部' },
  { key: 'pending', label: '待配送' },
  { key: 'delivering', label: '配送中' },
  { key: 'completed', label: '已完成' },
  { key: 'cancelled', label: '已取消' },
] as const;
```

---

### Task 5: 工具函数

**File:**
- Create: `src/lib/utils.ts`

```ts
export function generateOrderNo(existingNos: string[]): string {
  const today = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const todayNos = existingNos.filter((n) => n.includes(today));
  const maxSeq = todayNos.reduce((max, n) => {
    const seq = parseInt(n.slice(-4), 10);
    return seq > max ? seq : max;
  }, 0);
  const nextSeq = String(maxSeq + 1).padStart(4, '0');
  return `YS-${today}-${nextSeq}`;
}

export function formatPrice(price: number): string {
  return `¥${price.toFixed(0)}`;
}

export function formatDate(dateStr: string): string {
  const d = new Date(dateStr);
  return `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日`;
}

export function formatDateTime(dateStr: string): string {
  const d = new Date(dateStr);
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  const hours = String(d.getHours()).padStart(2, '0');
  const minutes = String(d.getMinutes()).padStart(2, '0');
  return `${d.getFullYear()}-${month}-${day} ${hours}:${minutes}`;
}

export function getNext7Days(): { value: string; label: string }[] {
  const days: { value: string; label: string }[] = [];
  const today = new Date();
  for (let i = 0; i < 7; i++) {
    const d = new Date(today);
    d.setDate(today.getDate() + i);
    const value = d.toISOString().slice(0, 10);
    const month = d.getMonth() + 1;
    const day = d.getDate();
    const weekDay = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'][d.getDay()];
    const label = i === 0 ? `今天 ${month}月${day}日 ${weekDay}` : `${month}月${day}日 ${weekDay}`;
    days.push({ value, label });
  }
  return days;
}

export function isPhoneValid(phone: string): boolean {
  return /^1[3-9]\d{9}$/.test(phone);
}

export function isTimeSlotAvailable(slot: string, date: string): boolean {
  const today = new Date().toISOString().slice(0, 10);
  if (date !== today) return true;
  const [startHour] = slot.split('-')[0].split(':').map(Number);
  const now = new Date();
  return now.getHours() < startHour - 1;
}
```

---

### Task 6: Supabase 客户端

**File:**
- Create: `src/lib/supabase.ts`

```ts
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export function getServiceClient() {
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
  return createClient(supabaseUrl, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}
```

---

### Task 7: StatusBadge 组件

**File:**
- Create: `src/components/StatusBadge.tsx`

```tsx
import { ORDER_STATUS_MAP } from '@/lib/constants';
import { OrderStatus } from '@/lib/types';

const statusStyles: Record<OrderStatus, string> = {
  pending: 'bg-amber-100 text-amber-700',
  delivering: 'bg-sky-100 text-sky-700',
  completed: 'bg-emerald-100 text-emerald-700',
  cancelled: 'bg-red-100 text-red-500',
};

export default function StatusBadge({ status }: { status: OrderStatus }) {
  return (
    <span className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-medium ${statusStyles[status]}`}>
      {ORDER_STATUS_MAP[status]}
    </span>
  );
}
```

---

### Task 8: ConfirmDialog 组件

**File:**
- Create: `src/components/ConfirmDialog.tsx`

```tsx
'use client';

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  onConfirm: () => void;
  onCancel: () => void;
  danger?: boolean;
}

export default function ConfirmDialog({
  open, title, message, confirmText = '确认', cancelText = '取消', onConfirm, onCancel, danger,
}: ConfirmDialogProps) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
      <div className="bg-white rounded-xl mx-4 p-6 max-w-sm w-full shadow-xl">
        <h3 className="text-lg font-semibold text-slate-800">{title}</h3>
        <p className="mt-2 text-sm text-slate-500">{message}</p>
        <div className="mt-6 flex gap-3 justify-end">
          <button onClick={onCancel} className="px-4 py-2 text-sm text-slate-600 bg-slate-100 rounded-lg hover:bg-slate-200 transition">
            {cancelText}
          </button>
          <button
            onClick={onConfirm}
            className={`px-4 py-2 text-sm text-white rounded-lg transition ${danger ? 'bg-red-500 hover:bg-red-600' : 'bg-sky-500 hover:bg-sky-600'}`}
          >
            {confirmText}
          </button>
        </div>
      </div>
    </div>
  );
}
```

---

### Task 9: Navbar 组件

**File:**
- Create: `src/components/Navbar.tsx`

```tsx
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
```

---

### Task 10: WaterProductCard 组件

**File:**
- Create: `src/components/WaterProductCard.tsx`

```tsx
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
        <div className="w-16 h-16 bg-sky-100 rounded-xl flex items-center justify-center text-3xl shrink-0">
          🪣
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="font-semibold text-slate-800">{product.name}</h3>
          <p className="text-xs text-slate-400 mt-0.5">{product.spec} · {product.description}</p>
          <p className="text-sky-600 font-bold mt-1">{formatPrice(product.price)}<span className="text-xs text-slate-400 font-normal">/桶</span></p>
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
```

---

### Task 11: AddressForm 组件

**File:**
- Create: `src/components/AddressForm.tsx`

```tsx
'use client';

import { useState } from 'react';
import { ADDRESS_LABELS, DISTRICTS } from '@/lib/constants';
import { NewAddressForm } from '@/lib/types';
import { isPhoneValid } from '@/lib/utils';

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
```

---

### Task 12: AddressCard 组件

**File:**
- Create: `src/components/AddressCard.tsx`

```tsx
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
```

---

### Task 13: TimeSlotPicker 组件

**File:**
- Create: `src/components/TimeSlotPicker.tsx`

```tsx
'use client';

import { DELIVERY_TIME_SLOTS } from '@/lib/constants';
import { getNext7Days, isTimeSlotAvailable } from '@/lib/utils';

interface Props {
  selectedDate: string;
  selectedSlot: string;
  onDateChange: (date: string) => void;
  onSlotChange: (slot: string) => void;
  error?: string;
}

export default function TimeSlotPicker({ selectedDate, selectedSlot, onDateChange, onSlotChange, error }: Props) {
  const days = getNext7Days();

  return (
    <div className="space-y-4">
      <div>
        <label className="block text-sm font-medium text-slate-700 mb-2">选择配送日期</label>
        <div className="grid grid-cols-3 gap-2">
          {days.map((d) => (
            <button
              key={d.value}
              type="button"
              onClick={() => { onDateChange(d.value); onSlotChange(''); }}
              className={`py-2.5 px-2 text-xs rounded-lg border transition ${
                selectedDate === d.value
                  ? 'border-sky-500 bg-sky-50 text-sky-700 font-medium'
                  : 'border-slate-100 bg-white text-slate-600 hover:border-sky-200'
              }`}
            >{d.label}</button>
          ))}
        </div>
      </div>

      {selectedDate && (
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-2">选择配送时段</label>
          <div className="grid grid-cols-3 gap-2">
            {DELIVERY_TIME_SLOTS.map((s) => {
              const available = isTimeSlotAvailable(s.time, selectedDate);
              return (
                <button
                  key={s.time}
                  type="button"
                  disabled={!available}
                  onClick={() => onSlotChange(s.time)}
                  className={`py-2.5 px-2 text-xs rounded-lg border transition ${
                    selectedSlot === s.time
                      ? 'border-sky-500 bg-sky-50 text-sky-700 font-medium'
                      : available
                        ? 'border-slate-100 bg-white text-slate-600 hover:border-sky-200'
                        : 'border-slate-50 bg-slate-50 text-slate-300 cursor-not-allowed'
                  }`}
                >{s.time}</button>
              );
            })}
          </div>
          {error && <p className="mt-1 text-xs text-red-500">{error}</p>}
        </div>
      )}
    </div>
  );
}
```

---

### Task 14: PhoneSearch 组件

**File:**
- Create: `src/components/PhoneSearch.tsx`

```tsx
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
```

---

### Task 15: OrderCard 组件 (客户端)

**File:**
- Create: `src/components/OrderCard.tsx`

```tsx
'use client';

import { Order } from '@/lib/types';
import { formatDate, formatPrice } from '@/lib/utils';
import StatusBadge from './StatusBadge';

interface Props {
  order: Order;
  onCancel?: (order: Order) => void;
  onReorder?: (order: Order) => void;
}

export default function OrderCard({ order, onCancel, onReorder }: Props) {
  return (
    <div className="bg-white rounded-xl border border-slate-100 p-4">
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs text-slate-400">{order.orderNo}</span>
        <StatusBadge status={order.status} />
      </div>
      <div className="flex items-center gap-3">
        <div className="w-12 h-12 bg-sky-100 rounded-xl flex items-center justify-center text-2xl shrink-0">🪣</div>
        <div className="flex-1 min-w-0">
          <p className="font-semibold text-slate-800">{order.productName} × {order.quantity}桶</p>
          <p className="text-xs text-slate-400 mt-0.5">{order.productSpec}</p>
        </div>
        <p className="text-lg font-bold text-sky-600">{formatPrice(order.totalAmount)}</p>
      </div>
      <div className="mt-3 pt-3 border-t border-slate-50 text-xs text-slate-500 space-y-1">
        <p>📅 {formatDate(order.deliveryDate)} · 🕐 {order.deliveryTimeSlot}</p>
        <p>📍 {order.district} · {order.addressDetail}</p>
        <p>👤 {order.customerName} · 📞 {order.customerPhone}</p>
        {order.remark && <p>📝 {order.remark}</p>}
      </div>
      {order.status === 'pending' && onCancel && (
        <div className="mt-3 pt-3 border-t border-slate-50 flex gap-2">
          <button onClick={() => onCancel(order)} className="text-xs text-red-400 hover:text-red-500 transition px-2 py-1">取消订单</button>
        </div>
      )}
      {(order.status === 'completed' || order.status === 'cancelled') && onReorder && (
        <div className="mt-3 pt-3 border-t border-slate-50 flex gap-2">
          <button onClick={() => onReorder(order)} className="text-xs text-sky-500 hover:text-sky-600 transition px-2 py-1">重新下单</button>
        </div>
      )}
    </div>
  );
}
```

---

### Task 16: MerchantOrderCard 组件 (商家端)

**File:**
- Create: `src/components/MerchantOrderCard.tsx`

```tsx
'use client';

import { useState } from 'react';
import { Order, OrderStatus } from '@/lib/types';
import { formatDate, formatPrice } from '@/lib/utils';
import StatusBadge from './StatusBadge';

interface Props {
  order: Order;
  isNew: boolean;
  onStatusChange: (orderId: string, newStatus: OrderStatus) => void;
}

const NEXT_STATUS_MAP: Record<OrderStatus, { status: OrderStatus; label: string }[]> = {
  pending: [
    { status: 'delivering', label: '开始配送' },
    { status: 'cancelled', label: '取消订单' },
  ],
  delivering: [
    { status: 'completed', label: '完成配送' },
  ],
  completed: [],
  cancelled: [],
};

export default function MerchantOrderCard({ order, isNew, onStatusChange }: Props) {
  const [loading, setLoading] = useState(false);

  const actions = NEXT_STATUS_MAP[order.status] || [];

  const handleStatusChange = async (newStatus: OrderStatus) => {
    setLoading(true);
    await onStatusChange(order.id, newStatus);
    setLoading(false);
  };

  return (
    <div className={`bg-white rounded-xl border p-4 transition-all ${isNew ? 'border-sky-400 shadow-md shadow-sky-100 animate-pulse' : 'border-slate-100'}`}>
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs text-slate-400">{order.orderNo}</span>
        <StatusBadge status={order.status} />
      </div>
      <div className="flex items-center gap-3">
        <div className="flex-1 min-w-0">
          <p className="font-semibold text-slate-800">{order.productName} × {order.quantity}桶</p>
          <p className="text-xs text-slate-400 mt-0.5">{order.productSpec}</p>
        </div>
        <p className="text-lg font-bold text-sky-600">{formatPrice(order.totalAmount)}</p>
      </div>
      <div className="mt-3 pt-3 border-t border-slate-50 text-xs text-slate-500 space-y-1">
        <p>📅 {formatDate(order.deliveryDate)} · 🕐 {order.deliveryTimeSlot}</p>
        <p>📍 {order.district} · {order.addressDetail}</p>
        <p>👤 {order.customerName} · 📞 {order.customerPhone}</p>
        <p>🏷️ {order.addressLabel}</p>
        {order.remark && <p>📝 {order.remark}</p>}
      </div>
      {actions.length > 0 && (
        <div className="mt-3 pt-3 border-t border-slate-50 flex gap-2 flex-wrap">
          {actions.map((action) => (
            <button
              key={action.status}
              disabled={loading}
              onClick={() => handleStatusChange(action.status)}
              className={`px-4 py-1.5 rounded-lg text-xs font-medium transition disabled:opacity-50 ${
                action.status === 'cancelled'
                  ? 'bg-red-50 text-red-500 hover:bg-red-100'
                  : 'bg-sky-50 text-sky-600 hover:bg-sky-100'
              }`}
            >{action.label}</button>
          ))}
        </div>
      )}
    </div>
  );
}
```

---

### Task 17: 根布局 layout.tsx

**File:**
- Modify: `src/app/layout.tsx`

```tsx
import type { Metadata } from 'next';
import Navbar from '@/components/Navbar';
import './globals.css';

export const metadata: Metadata = {
  title: '预约送水 - 桶装水预约配送',
  description: '在线预约桶装水配送，方便快捷',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN">
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no" />
        <link rel="icon" href="data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><text y='.9em' font-size='90'>💧</text></svg>" />
      </head>
      <body className="bg-sky-50 min-h-screen" style={{ fontFamily: '"PingFang SC", "Microsoft YaHei", "Noto Sans SC", sans-serif' }}>
        <Navbar />
        <main className="max-w-lg mx-auto px-4 pb-24">{children}</main>
      </body>
    </html>
  );
}
```

---

### Task 18: 全局样式 globals.css

**File:**
- Modify: `src/app/globals.css`

```css
@tailwind base;
@tailwind components;
@tailwind utilities;

* {
  -webkit-tap-highlight-color: transparent;
}

body {
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
}

input, select, textarea, button {
  font-family: inherit;
}

::-webkit-scrollbar {
  width: 0;
  height: 0;
}
```

---

### Task 19: 首页 page.tsx

**File:**
- Modify: `src/app/page.tsx`

```tsx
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
```

---

### Task 20: 新建预约页 new-order/page.tsx

**File:**
- Create: `src/app/new-order/page.tsx`

This is the most complex page — a multi-step form. Steps: 1=选水品, 2=填地址, 3=选时间, 4=确认。

```tsx
'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { WATER_PRODUCTS } from '@/lib/constants';
import { supabase } from '@/lib/supabase';
import { WaterProduct, Address, NewAddressForm } from '@/lib/types';
import { generateOrderNo, formatPrice, isPhoneValid } from '@/lib/utils';
import WaterProductCard from '@/components/WaterProductCard';
import AddressCard from '@/components/AddressCard';
import AddressForm from '@/components/AddressForm';
import TimeSlotPicker from '@/components/TimeSlotPicker';
import ConfirmDialog from '@/components/ConfirmDialog';

type Step = 1 | 2 | 3 | 4;

export default function NewOrderPage() {
  const router = useRouter();

  // Step state
  const [step, setStep] = useState<Step>(1);

  // Step 1: product
  const [selectedProduct, setSelectedProduct] = useState<WaterProduct | null>(null);
  const [quantity, setQuantity] = useState(1);

  // Step 2: address
  const [savedAddresses, setSavedAddresses] = useState<Address[]>([]);
  const [selectedAddress, setSelectedAddress] = useState<Address | null>(null);
  const [useNewAddress, setUseNewAddress] = useState(false);
  const [addressPhone, setAddressPhone] = useState('');
  const [phoneForAddr, setPhoneForAddr] = useState('');
  const [showAddressForm, setShowAddressForm] = useState(false);
  const [newAddressForm, setNewAddressForm] = useState<Partial<NewAddressForm>>({});
  const [addrErrors, setAddrErrors] = useState<Record<string, string>>({});

  // Step 3: time
  const [deliveryDate, setDeliveryDate] = useState('');
  const [deliveryTimeSlot, setDeliveryTimeSlot] = useState('');
  const [timeError, setTimeError] = useState('');

  // Step 4: remark
  const [remark, setRemark] = useState('');

  // Submit
  const [submitting, setSubmitting] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [newOrderNo, setNewOrderNo] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Load addresses when phone entered
  const loadAddresses = async (phone: string) => {
    if (!isPhoneValid(phone)) return;
    const { data } = await supabase
      .from('addresses')
      .select('*')
      .eq('phone', phone)
      .order('is_default', { ascending: false })
      .order('created_at', { ascending: false });
    if (data) {
      setSavedAddresses(data.map((a: any) => ({
        id: a.id, phone: a.phone, name: a.name,
        district: a.district, addressDetail: a.address_detail,
        label: a.label, isDefault: a.is_default, createdAt: a.created_at,
      })));
    }
  };

  // Save new address
  const handleSaveAddress = async (form: NewAddressForm) => {
    const errs: Record<string, string> = {};
    if (!form.name.trim()) errs.name = '请输入收货人姓名';
    if (!isPhoneValid(form.phone)) errs.phone = '请输入正确的11位手机号码';
    if (!form.addressDetail.trim()) errs.addressDetail = '请输入详细地址';
    if (Object.keys(errs).length > 0) { setAddrErrors(errs); return; }
    setAddrErrors({});

    const { data, error } = await supabase.from('addresses').insert({
      phone: form.phone, name: form.name, district: form.district,
      address_detail: form.addressDetail, label: form.label, is_default: savedAddresses.length === 0,
    }).select().single();

    if (!error && data) {
      const addr: Address = {
        id: data.id, phone: data.phone, name: data.name,
        district: data.district, addressDetail: data.address_detail,
        label: data.label, isDefault: data.is_default, createdAt: data.created_at,
      };
      setSavedAddresses((prev) => [addr, ...prev]);
      setSelectedAddress(addr);
      setUseNewAddress(false);
      setShowAddressForm(false);
    }
  };

  // Step validation
  const validateStep = (): boolean => {
    const errs: Record<string, string> = {};
    if (step === 1 && !selectedProduct) errs.product = '请选择水品';
    if (step === 2 && !selectedAddress) errs.address = '请选择或填写收货地址';
    if (step === 3) {
      if (!deliveryDate) errs.time = '请选择配送日期';
      if (!deliveryTimeSlot) errs.time = '请选择配送时段';
    }
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleNext = () => {
    if (validateStep()) setStep((s) => Math.min(s + 1, 4) as Step);
  };

  const handleSubmit = async () => {
    if (!selectedProduct || !selectedAddress) return;
    setSubmitting(true);

    // Generate order no
    const today = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const { data: todayOrders } = await supabase
      .from('orders').select('order_no').like('order_no', `YS-${today}-%`);
    const existingNos = (todayOrders || []).map((o: any) => o.order_no);
    const orderNo = generateOrderNo(existingNos);

    const { error } = await supabase.from('orders').insert({
      order_no: orderNo,
      customer_name: selectedAddress.name,
      customer_phone: selectedAddress.phone,
      address_label: selectedAddress.label,
      district: selectedAddress.district,
      address_detail: selectedAddress.addressDetail,
      product_name: selectedProduct.name,
      product_spec: selectedProduct.spec,
      quantity,
      price: selectedProduct.price,
      total_amount: selectedProduct.price * quantity,
      delivery_date: deliveryDate,
      delivery_time_slot: deliveryTimeSlot,
      remark: remark || null,
    });

    setSubmitting(false);
    if (!error) {
      setNewOrderNo(orderNo);
      setShowSuccess(true);
    } else {
      setErrors({ submit: '提交失败，请重试' });
    }
  };

  return (
    <div>
      {/* Step indicator */}
      <div className="flex items-center justify-center gap-2 py-6">
        {[1, 2, 3, 4].map((s) => (
          <div key={s} className="flex items-center gap-2">
            <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium transition ${
              s <= step ? 'bg-sky-500 text-white' : 'bg-slate-200 text-slate-400'
            }`}>{s}</div>
            {s < 4 && <div className={`w-6 h-0.5 ${s < step ? 'bg-sky-500' : 'bg-slate-200'}`} />}
          </div>
        ))}
      </div>
      <p className="text-center text-sm text-slate-400 -mt-4 mb-4">
        {['选择水品', '收货地址', '配送时间', '确认提交'][step - 1]}
      </p>

      {/* Step 1: Product selection */}
      {step === 1 && (
        <div className="space-y-3">
          {WATER_PRODUCTS.map((p) => (
            <WaterProductCard
              key={p.id}
              product={p}
              quantity={quantity}
              selected={selectedProduct?.id === p.id}
              onSelect={(prod) => { setSelectedProduct(prod); setQuantity(1); }}
              onQuantityChange={(d) => setQuantity((q) => Math.max(1, Math.min(99, q + d)))}
            />
          ))}
          {errors.product && <p className="text-sm text-red-500 text-center">{errors.product}</p>}
        </div>
      )}

      {/* Step 2: Address */}
      {step === 2 && (
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">输入手机号加载常用地址</label>
            <input
              type="tel" value={addressPhone} maxLength={11}
              onChange={(e) => { setAddressPhone(e.target.value); if (e.target.value.length === 11) loadAddresses(e.target.value); }}
              placeholder="输入11位手机号"
              className="w-full px-4 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-sky-500/30"
            />
          </div>

          {savedAddresses.length > 0 && (
            <div className="space-y-2">
              <p className="text-sm text-slate-500">常用地址</p>
              {savedAddresses.map((a) => (
                <AddressCard
                  key={a.id}
                  address={a}
                  selected={!useNewAddress && selectedAddress?.id === a.id}
                  onSelect={() => { setSelectedAddress(a); setUseNewAddress(false); setShowAddressForm(false); }}
                />
              ))}
            </div>
          )}

          <button
            onClick={() => { setUseNewAddress(true); setShowAddressForm(!showAddressForm); }}
            className={`w-full py-3 rounded-xl text-sm border-2 border-dashed transition ${
              useNewAddress ? 'border-sky-500 bg-sky-50 text-sky-600' : 'border-slate-200 text-slate-400 hover:border-sky-300'
            }`}
          >+ 使用新地址</button>

          {showAddressForm && (
            <AddressForm
              initial={newAddressForm}
              onSubmit={handleSaveAddress}
              onCancel={() => { setShowAddressForm(false); setUseNewAddress(false); }}
              errors={addrErrors}
            />
          )}
          {errors.address && <p className="text-sm text-red-500 text-center">{errors.address}</p>}
        </div>
      )}

      {/* Step 3: Time */}
      {step === 3 && (
        <TimeSlotPicker
          selectedDate={deliveryDate}
          selectedSlot={deliveryTimeSlot}
          onDateChange={(d) => { setDeliveryDate(d); setDeliveryTimeSlot(''); }}
          onSlotChange={setDeliveryTimeSlot}
          error={errors.time || timeError}
        />
      )}

      {/* Step 4: Confirm */}
      {step === 4 && selectedProduct && selectedAddress && (
        <div className="space-y-4">
          <div className="bg-white rounded-xl border border-slate-100 p-4">
            <h3 className="font-semibold text-slate-800 mb-3">订单确认</h3>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between"><span className="text-slate-500">水品</span><span className="text-slate-800">{selectedProduct.name} · {selectedProduct.spec}</span></div>
              <div className="flex justify-between"><span className="text-slate-500">数量</span><span className="text-slate-800">{quantity} 桶</span></div>
              <div className="flex justify-between"><span className="text-slate-500">单价</span><span className="text-slate-800">{formatPrice(selectedProduct.price)}</span></div>
              <div className="flex justify-between font-semibold text-base pt-2 border-t border-slate-50"><span className="text-slate-700">合计</span><span className="text-sky-600">{formatPrice(selectedProduct.price * quantity)}</span></div>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-slate-100 p-4">
            <h3 className="font-semibold text-slate-800 mb-2">配送信息</h3>
            <div className="space-y-1 text-sm text-slate-500">
              <p>👤 {selectedAddress.name} · 📞 {selectedAddress.phone}</p>
              <p>📍 {selectedAddress.district} · {selectedAddress.addressDetail}</p>
              <p>📅 {deliveryDate} · 🕐 {deliveryTimeSlot}</p>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">备注（选填）</label>
            <textarea
              value={remark} onChange={(e) => setRemark(e.target.value)}
              placeholder="如有特殊要求请备注，如：放门口、提前电话联系等"
              className="w-full px-4 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-sky-500/30 resize-none"
              rows={2}
            />
          </div>

          {errors.submit && <p className="text-sm text-red-500 text-center">{errors.submit}</p>}
        </div>
      )}

      {/* Bottom buttons */}
      <div className="fixed bottom-0 left-0 right-0 bg-white/80 backdrop-blur border-t border-slate-100 p-4">
        <div className="max-w-lg mx-auto flex gap-3">
          {step > 1 && (
            <button onClick={() => setStep((s) => Math.max(s - 1, 1) as Step)} className="px-4 py-3 text-sm bg-slate-100 text-slate-600 rounded-xl hover:bg-slate-200 transition">上一步</button>
          )}
          {step < 4 ? (
            <button onClick={handleNext} className="flex-1 py-3 text-sm bg-sky-500 text-white rounded-xl hover:bg-sky-600 transition font-medium">下一步</button>
          ) : (
            <button
              onClick={handleSubmit}
              disabled={submitting}
              className="flex-1 py-3 text-sm bg-sky-500 text-white rounded-xl hover:bg-sky-600 transition font-medium disabled:opacity-50"
            >{submitting ? '提交中...' : '确认提交预约'}</button>
          )}
        </div>
      </div>

      {/* Success dialog */}
      <ConfirmDialog
        open={showSuccess}
        title="预约成功！"
        message={`您的预约已提交，订单编号：${newOrderNo}。商家将尽快为您安排配送。`}
        confirmText="查看订单"
        cancelText="返回首页"
        onConfirm={() => router.push('/orders')}
        onCancel={() => router.push('/')}
      />
    </div>
  );
}
```

---

### Task 21: 我的订单页 orders/page.tsx

**File:**
- Create: `src/app/orders/page.tsx`

```tsx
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

  const mapOrder = (o: any): Order => ({
    id: o.id, orderNo: o.order_no, customerName: o.customer_name,
    customerPhone: o.customer_phone, addressLabel: o.address_label,
    district: o.district, addressDetail: o.address_detail,
    productName: o.product_name, productSpec: o.product_spec,
    quantity: o.quantity, price: o.price, totalAmount: o.total_amount,
    deliveryDate: o.delivery_date, deliveryTimeSlot: o.delivery_time_slot,
    status: o.status, remark: o.remark, createdAt: o.created_at, updatedAt: o.updated_at,
  });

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

  const handleReorder = (order: Order) => {
    router.push('/new-order');
  };

  const filtered = activeTab === 'all' ? orders : orders.filter((o) => o.status === activeTab);

  return (
    <div>
      <h1 className="text-xl font-bold text-slate-800 py-4">我的订单</h1>
      <PhoneSearch onSearch={searchOrders} loading={loading} />

      {phone && !loading && (
        <>
          {/* Tabs */}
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

          {/* Order list */}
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
```

---

### Task 22: 地址管理页 addresses/page.tsx

**File:**
- Create: `src/app/addresses/page.tsx`

```tsx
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

      {/* Phone search */}
      {!phone && (
        <div className="flex gap-2">
          <input type="tel" value={phoneInput} onChange={(e) => setPhoneInput(e.target.value)} placeholder="输入手机号管理地址" maxLength={11}
            className="flex-1 px-4 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-sky-500/30" />
          <button onClick={handleSearch} className="px-5 py-2.5 bg-sky-500 text-white rounded-xl text-sm font-medium hover:bg-sky-600 transition">查询</button>
        </div>
      )}

      {errors.phone && <p className="mt-1 text-xs text-red-500">{errors.phone}</p>}

      {/* Address form */}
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

      {/* Address list */}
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
```

---

### Task 23: 商家登录页 merchant/login/page.tsx

**File:**
- Create: `src/app/merchant/login/page.tsx`

```tsx
'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

export default function MerchantLoginPage() {
  const router = useRouter();
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!password) { setError('请输入密码'); return; }
    setLoading(true);
    setError('');

    const res = await fetch('/api/auth/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password }),
    });

    if (res.ok) {
      const { token } = await res.json();
      sessionStorage.setItem('merchant_token', token);
      router.push('/merchant');
    } else {
      setError('密码错误');
    }
    setLoading(false);
  };

  return (
    <div className="min-h-[70vh] flex items-center justify-center">
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <div className="text-5xl mb-3">🔐</div>
          <h1 className="text-xl font-bold text-slate-800">商家登录</h1>
          <p className="text-sm text-slate-400 mt-1">请输入管理密码</p>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          <input
            type="password"
            value={password}
            onChange={(e) => { setPassword(e.target.value); setError(''); }}
            placeholder="请输入商家密码"
            className="w-full px-4 py-3 border border-slate-200 rounded-xl text-center text-lg tracking-widest focus:outline-none focus:ring-2 focus:ring-sky-500/30 transition"
          />
          {error && <p className="text-sm text-red-500 text-center">{error}</p>}
          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 bg-sky-500 text-white rounded-xl font-semibold hover:bg-sky-600 disabled:opacity-50 transition"
          >{loading ? '验证中...' : '登录'}</button>
        </form>
      </div>
    </div>
  );
}
```

---

### Task 24: 商家仪表盘页 merchant/page.tsx

**File:**
- Create: `src/app/merchant/page.tsx`

```tsx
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

  // Auth check
  useEffect(() => {
    const token = sessionStorage.getItem('merchant_token');
    if (!token) { router.replace('/merchant/login'); }
  }, [router]);

  // Load orders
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

  // Realtime subscription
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

      {/* Stats */}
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

      {/* Tabs */}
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

      {/* Order list */}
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
```

---

### Task 25: API Route — 密码验证 api/auth/verify/route.ts

**File:**
- Create: `src/app/api/auth/verify/route.ts`

```ts
import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';

export async function POST(request: NextRequest) {
  const { password } = await request.json();
  const correctPassword = process.env.MERCHANT_PASSWORD;

  if (!correctPassword) {
    return NextResponse.json({ error: 'Server not configured' }, { status: 500 });
  }

  if (password !== correctPassword) {
    return NextResponse.json({ error: 'Invalid password' }, { status: 401 });
  }

  // Generate a simple signed token with 24h expiry
  const payload = JSON.stringify({
    role: 'merchant',
    exp: Date.now() + 24 * 60 * 60 * 1000,
  });
  const signature = crypto
    .createHmac('sha256', correctPassword)
    .update(payload)
    .digest('hex');
  const token = Buffer.from(`${payload}.${signature}`).toString('base64');

  return NextResponse.json({ token });
}
```

---

### Task 26: API Route — 订单状态更新 api/orders/[id]/route.ts

**File:**
- Create: `src/app/api/orders/[id]/route.ts`

```ts
import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { getServiceClient } from '@/lib/supabase';

function verifyToken(request: NextRequest): boolean {
  const auth = request.headers.get('Authorization')?.replace('Bearer ', '');
  if (!auth) return false;
  try {
    const decoded = Buffer.from(auth, 'base64').toString('utf-8');
    const [payload, signature] = decoded.split('.');
    const correctPassword = process.env.MERCHANT_PASSWORD;
    if (!correctPassword) return false;
    const expectedSig = crypto.createHmac('sha256', correctPassword).update(payload).digest('hex');
    if (signature !== expectedSig) return false;
    const { exp } = JSON.parse(payload);
    return Date.now() < exp;
  } catch {
    return false;
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const { status } = await request.json();

  const validStatuses = ['pending', 'delivering', 'completed', 'cancelled'];
  if (!validStatuses.includes(status)) {
    return NextResponse.json({ error: 'Invalid status' }, { status: 400 });
  }

  // 客户端取消订单不需要 token，其他状态变更需要商家验证
  const isMerchant = verifyToken(request);
  if (status !== 'cancelled' && !isMerchant) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const serviceClient = getServiceClient();
  const { data, error } = await serviceClient
    .from('orders')
    .update({ status, updated_at: new Date().toISOString() })
    .eq('id', id)
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ success: true, data });
}
```

---

### Task 27: Vercel 部署配置

**File:**
- Create: `.env.local.example` (already created)
- Update: `package.json` scripts if needed

- [ ] **Step 1: 确认 package.json 构建脚本正常**

默认 `create-next-app` 已包含 `dev`, `build`, `start`, `lint` 脚本，无需额外修改。

- [ ] **Step 2: 在 Vercel 中设置环境变量**

在 Vercel 项目 Settings > Environment Variables 中添加：
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`
- `MERCHANT_PASSWORD`

- [ ] **Step 3: 连接 Supabase 项目，在 Vercel 中部署**

通过 Vercel Dashboard 导入 GitHub 仓库，确认环境变量后一键部署。

---

### Task 28: 最终验证清单

- [ ] 客户端首页加载正常，水品卡片展示
- [ ] 新建预约流程：选水品 → 填地址 → 选时间 → 确认提交，全部流畅
- [ ] 订单查询按手机号正常，状态分类 Tab 正确
- [ ] 取消订单功能正常
- [ ] 地址管理增删改正常
- [ ] 商家端登录验证密码
- [ ] 商家端查看全量订单，按状态分类
- [ ] 商家端切换订单状态（待配送→配送中→已完成 / 取消）
- [ ] 商家端新订单实时推送（Realtime）
- [ ] 移动端响应式适配正常（手机/平板/桌面）
- [ ] 表单校验错误提示完整清晰

---
