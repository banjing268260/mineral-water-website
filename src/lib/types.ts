export interface WaterProduct {
  id: string;
  name: string;
  spec: string;
  price: number;
  unit: string;
  description: string;
   image: string;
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
