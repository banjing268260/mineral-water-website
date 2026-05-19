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
