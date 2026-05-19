-- 预约送水 Supabase 数据库初始化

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

-- 启用 RLS
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE addresses ENABLE ROW LEVEL SECURITY;

-- orders: 允许任何人插入
CREATE POLICY "Allow insert for all" ON orders
  FOR INSERT WITH CHECK (true);

-- orders: 允许查询
CREATE POLICY "Allow select for all" ON orders
  FOR SELECT USING (true);

-- addresses: 允许任何人插入
CREATE POLICY "Allow insert for all" ON addresses
  FOR INSERT WITH CHECK (true);

-- addresses: 允许查询
CREATE POLICY "Allow select for all" ON addresses
  FOR SELECT USING (true);

-- addresses: 允许删除
CREATE POLICY "Allow delete by phone" ON addresses
  FOR DELETE USING (true);

-- 为 orders 表启用实时订阅
ALTER PUBLICATION supabase_realtime ADD TABLE orders;
