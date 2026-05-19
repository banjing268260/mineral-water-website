'use client';

import { useState } from 'react';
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
  const [step, setStep] = useState<Step>(1);
  const [selectedProduct, setSelectedProduct] = useState<WaterProduct | null>(null);
  const [quantity, setQuantity] = useState(1);

  const [savedAddresses, setSavedAddresses] = useState<Address[]>([]);
  const [selectedAddress, setSelectedAddress] = useState<Address | null>(null);
  const [useNewAddress, setUseNewAddress] = useState(false);
  const [addressPhone, setAddressPhone] = useState('');
  const [showAddressForm, setShowAddressForm] = useState(false);
  const [newAddressForm] = useState<Partial<NewAddressForm>>({});
  const [addrErrors, setAddrErrors] = useState<Record<string, string>>({});

  const [deliveryDate, setDeliveryDate] = useState('');
  const [deliveryTimeSlot, setDeliveryTimeSlot] = useState('');

  const [remark, setRemark] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [newOrderNo, setNewOrderNo] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});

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

  const handleSaveAddress = async (form: NewAddressForm) => {
    const errs: Record<string, string> = {};
    if (!form.name.trim()) errs.name = '请输入收货人姓名';
    if (!isPhoneValid(form.phone)) errs.phone = '请输入正确的11位手机号码';
    if (!form.addressDetail.trim()) errs.addressDetail = '请输入详细地址';
    if (Object.keys(errs).length > 0) { setAddrErrors(errs); return; }
    setAddrErrors({});

    const { data, error } = await supabase.from('addresses').insert({
      phone: form.phone, name: form.name, district: form.district,
      address_detail: form.addressDetail, label: form.label,
      is_default: savedAddresses.length === 0,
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
                  showActions={false}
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

      {step === 3 && (
        <TimeSlotPicker
          selectedDate={deliveryDate}
          selectedSlot={deliveryTimeSlot}
          onDateChange={(d) => { setDeliveryDate(d); setDeliveryTimeSlot(''); }}
          onSlotChange={setDeliveryTimeSlot}
          error={errors.time}
        />
      )}

      {step === 4 && selectedProduct && selectedAddress && (
        <div className="space-y-4">
          <div className="bg-white rounded-xl border border-slate-100 p-4">
            <h3 className="font-semibold text-slate-800 mb-3">订单确认</h3>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between"><span className="text-slate-500">水品</span><span className="text-slate-800">{selectedProduct.name} · {selectedProduct.spec}</span></div>
              <div className="flex justify-between"><span className="text-slate-500">数量</span><span className="text-slate-800">{quantity} {selectedProduct.unit}</span></div>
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
