# 预约送水 — 桶装水预约配送系统 设计方案

**日期**: 2026-05-19
**状态**: 已确认

---

## 1. 总体架构

```
┌──────────────────────────────────────────────────────┐
│                    Next.js App                        │
│                                                      │
│  ┌──────────────┐          ┌──────────────────┐      │
│  │   客户端路由   │          │   商家端路由       │      │
│  │  /            │          │  /merchant        │      │
│  │  /orders      │          │  /merchant/login  │      │
│  │  /addresses   │          │                   │      │
│  └──────┬───────┘          └────────┬──────────┘      │
│         │                           │                 │
│         └───────────┬───────────────┘                 │
│                     │                                 │
│              ┌──────▼──────┐                          │
│              │  Supabase   │                          │
│              │  PostgreSQL │  ← 实时订阅 (Realtime)    │
│              └─────────────┘                          │
└──────────────────────────────────────────────────────┘
```

- **客户端**：无需登录，打开即用。选水品 → 填地址 → 选时间 → 下单。通过手机号查询自己的订单。
- **商家端**：`/merchant` 路由，输入密码验证后进入仪表盘，查看全量订单，实时更新状态。
- **数据层**：Supabase PostgreSQL，SDK 直连。客户端用 `anon` key，商家端状态操作用 Service Key 走 API Route。
- **实时同步**：商家端订阅 Supabase Realtime，客户端有新订单插入时商家端即时收到，无需手动刷新。

---

## 2. 路由与页面结构

| 路由 | 页面 | 核心功能 |
|------|------|---------|
| `/` | 首页 | Hero 区介绍服务、水品卡片列表、CTA 按钮"立即预约" |
| `/new-order` | 新建预约 | 步骤式表单：选水品&数量 → 填地址 → 选日期+时段 → 确认提交 |
| `/orders` | 我的订单 | 输入手机号查询，按状态 Tab 分类，卡片式列表 |
| `/addresses` | 常用地址管理 | 地址列表增删改，标签分类，设默认 |
| `/merchant/login` | 商家登录 | 密码输入 + 提交验证 |
| `/merchant` | 商家仪表盘 | 全量订单看板，4 状态 Tab，实时订单提醒，状态切换 |

---

## 3. 数据模型 (Supabase)

### orders 表

| 字段 | 类型 | 说明 |
|------|------|------|
| `id` | `uuid` (PK, gen_random_uuid) | 订单唯一 ID |
| `order_no` | `text` (unique, not null) | 订单编号，格式 `YS-YYYYMMDD-NNNN` |
| `customer_name` | `text` (not null) | 收货人姓名 |
| `customer_phone` | `text` (not null, indexed) | 手机号，客户端据此查询自己的订单 |
| `address_label` | `text` (not null) | 地址标签：家/公司/父母家 |
| `district` | `text` (not null) | 区域，如"朝阳区" |
| `address_detail` | `text` (not null) | 详细地址 |
| `product_name` | `text` (not null) | 水品名称 |
| `product_spec` | `text` (not null) | 规格，如"18.9L/桶" |
| `quantity` | `int` (not null) | 数量 |
| `price` | `numeric` (not null) | 单价 |
| `total_amount` | `numeric` (not null) | 总价 = 单价 × 数量 |
| `delivery_date` | `date` (not null) | 配送日期 |
| `delivery_time_slot` | `text` (not null) | 配送时段 |
| `status` | `text` (not null, default `pending`) | `pending` / `delivering` / `completed` / `cancelled` |
| `remark` | `text` (nullable) | 下单备注 |
| `created_at` | `timestamptz` (not null, default now()) | 创建时间 |
| `updated_at` | `timestamptz` (not null, default now()) | 更新时间 |

### addresses 表

| 字段 | 类型 | 说明 |
|------|------|------|
| `id` | `uuid` (PK, gen_random_uuid) | 地址唯一 ID |
| `phone` | `text` (not null, indexed) | 关联手机号 |
| `name` | `text` (not null) | 收货人姓名 |
| `district` | `text` (not null) | 区域 |
| `address_detail` | `text` (not null) | 详细地址 |
| `label` | `text` (not null) | 地址标签 |
| `is_default` | `bool` (default false) | 是否默认地址 |
| `created_at` | `timestamptz` (default now()) | 创建时间 |

### 安全策略 (RLS)

- **客户端** (`anon` key)：可 `INSERT` 订单/地址，可按手机号 `SELECT` 自己的订单和地址
- **商家端**：通过 Next.js API Route 使用 Service Key (`SUPABASE_SERVICE_ROLE_KEY`) 进行全量读写和状态更新，不暴露到前端

---

## 4. 数据流与实时同步

### 客户端下单流程

```
用户选择水品/数量 → 填写/选择地址 → 选日期时段 → 确认提交
                                                    │
                                          INSERT INTO orders
                                          (anon key，RLS 允许)
                                                    │
                                                    ▼
                                          Supabase 写入订单
                                                    │
                                          ┌─────────┴──────────┐
                                          ▼                    ▼
                                    客户端跳转订单页      商家端实时收到
                                    (按手机号查)         (Realtime INSERT)
```

### 商家端实时同步

1. 商家端加载时全量拉取：`SELECT * FROM orders WHERE delivery_date >= CURRENT_DATE ORDER BY created_at DESC`
2. 建立 Realtime 订阅：
   - 监听 `INSERT` → 新订单出现在列表中，蓝色闪烁提醒
   - 监听 `UPDATE` → 订单状态变化实时刷新
3. 商家更新状态时：
   - 调用 `PATCH /api/orders/[id]`，body `{ status }`
   - API Route 使用 Service Key 执行 UPDATE
   - UPDATE 广播给所有订阅者

### 客户端查订单

```
输入手机号 → SELECT * FROM orders WHERE customer_phone = $phone ORDER BY created_at DESC
→ 按 4 状态 Tab 分类展示
```

### 商家端密码验证

```
POST /api/auth/verify { password }
→ API Route 对比 MERCHANT_PASSWORD 环境变量
→ 成功返回 token（crypto 签名，24h 过期）
→ 前端存 sessionStorage
→ 后续 API Route 请求需 Authorization header
```

### 订单状态流转

```
pending (待配送) → delivering (配送中) → completed (已完成)
       │
       └──────────→ cancelled (已取消)
```

---

## 5. 组件树

```
src/
├── app/
│   ├── layout.tsx              ← 根布局 (字体、全局样式、Navbar)
│   ├── page.tsx                ← 首页
│   ├── new-order/
│   │   └── page.tsx            ← 新建预约 (步骤式表单)
│   ├── orders/
│   │   └── page.tsx            ← 我的订单
│   ├── addresses/
│   │   └── page.tsx            ← 常用地址管理
│   ├── merchant/
│   │   ├── login/page.tsx      ← 商家登录
│   │   └── page.tsx            ← 商家仪表盘
│   └── api/
│       ├── auth/verify/route.ts
│       └── orders/[id]/route.ts
├── components/
│   ├── Navbar.tsx              ← 顶部导航（客户端/商家端自动切换）
│   ├── WaterProductCard.tsx    ← 水品卡片（图、名称、规格、价格、数量选择）
│   ├── AddressForm.tsx         ← 地址表单（新增/编辑）
│   ├── AddressCard.tsx         ← 地址卡片（列表展示、操作按钮）
│   ├── TimeSlotPicker.tsx      ← 日期选择 + 时段选择
│   ├── OrderCard.tsx           ← 订单卡片（客户端视角）
│   ├── MerchantOrderCard.tsx   ← 订单卡片（商家端，含状态切换按钮）
│   ├── StatusBadge.tsx         ← 订单状态标签（颜色区分）
│   ├── PhoneSearch.tsx         ← 手机号查询组件
│   ├── ConfirmDialog.tsx       ← 通用确认弹窗
│   └── PasswordInput.tsx       ← 密码输入组件
├── lib/
│   ├── supabase.ts             ← Supabase 客户端初始化
│   ├── types.ts                ← TypeScript 类型定义
│   ├── constants.ts            ← 水品数据、时段定义等常量
│   └── utils.ts                ← 订单编号生成、价格计算、token 验证
```

---

## 6. UI 设计系统

### 配色方案 — 水蓝清新风

| 用途 | 色值 | Tailwind |
|------|------|----------|
| 主色 | `#0EA5E9` | `sky-500` |
| 主色深 | `#0284C7` | `sky-600` |
| 成功/完成 | `#10B981` | `emerald-500` |
| 警告/待处理 | `#F59E0B` | `amber-500` |
| 取消/危险 | `#EF4444` | `red-500` |
| 背景 | `#F0F9FF` | `sky-50` |
| 卡片 | `#FFFFFF` | `white` |
| 文字主 | `#1E293B` | `slate-800` |
| 文字辅 | `#64748B` | `slate-500` |

### 字体

中文优先字体栈：`"PingFang SC", "Microsoft YaHei", "Noto Sans SC", sans-serif`

### 响应式策略

- **手机** (<768px)：单列布局，底部固定 CTA 按钮，Tab 横向滚动
- **桌面** (≥768px)：最大宽度 480px 的卡片型容器居中，模拟 App 体验

### 关键交互

- 下单成功后弹出"预约成功"卡片，含订单编号和"查看订单"按钮
- 商家端新订单到达时卡片顶部蓝色闪烁指示
- 表单提交统一校验，缺失字段红色边框 + 具体错误提示
- 空状态展示引导占位图 + 操作链接

---

## 7. 业务配置

### 水品预设

集中在 `src/lib/constants.ts` 的 `WATER_PRODUCTS` 数组中，结构：

```ts
{ id: string, name: string, spec: "18.9L/桶", price: number, description: string, image?: string }
```

初期预设 4 款占位水品，品牌名可随时替换，规格统一 18.9L/桶，价格可配置。

### 配送时段

共 5 个时段，每个 2 小时窗口：

| 序号 | 时间范围 |
|------|---------|
| 1 | 08:00 - 10:00 |
| 2 | 10:00 - 12:00 |
| 3 | 14:00 - 16:00 |
| 4 | 16:00 - 18:00 |
| 5 | 18:00 - 20:00 |

可预约日期：今日起未来 7 天（含当日，但当日需提前 2 小时）。

### 订单编号规则

格式 `YS-YYYYMMDD-NNNN`，NNNN 为当日自增序号（0001 起），查询当日最大序号 +1 生成。

### 价格计算

`total_amount = price × quantity`，不设起送价和运费（后续可扩展）。

### 收货地址字段

- 收货人姓名（必填）
- 手机号码（必填，11 位）
- 区域选择（必填，如"朝阳区"）
- 详细地址（必填，手动输入）
- 地址标签（可选：家/公司/父母家）

---

## 8. 技术栈

| 层级 | 技术 |
|------|------|
| 框架 | Next.js 15 (App Router) |
| 语言 | TypeScript |
| 样式 | Tailwind CSS |
| 数据库 | Supabase (PostgreSQL + Realtime) |
| 部署 | Vercel |
| SDK | `@supabase/supabase-js` |

---

## 9. 环境变量

| 变量 | 说明 |
|------|------|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase 项目 URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase anon key（前端可用） |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase Service Key（仅 API Route 使用） |
| `MERCHANT_PASSWORD` | 商家端登录密码 |

---

## 10. 不包含的范围

- 用户注册/登录系统
- 支付功能
- 短信/推送通知
- 商家后台数据库管理界面
- 配送员端
- 多语言/国际化
