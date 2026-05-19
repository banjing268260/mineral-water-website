import { WaterProduct, DeliveryTimeSlot } from './types';

export const WATER_PRODUCTS: WaterProduct[] = [
  {
    id: 'water-1',
    name: '白家山泉桶装水',
    spec: '18.9L/桶',
    price: 8,
    unit: '桶',
    description: '天然山泉水，清甜甘冽，适合家庭饮用',
    image: '/images/water1.jpg',
  },
  {
    id: 'water-2',
    name: '仙女水单瓶',
    spec: '550ml/瓶',
    price: 1.5,
    unit: '瓶',
    description: '便携单瓶装，随时随地补充水分',
    image: '/images/water2.jpg',
  },
  {
    id: 'water-3',
    name: '仙女水箱装（粉瓶）',
    spec: '550ml×24瓶/箱',
    price: 48,
    unit: '箱',
    description: '粉色瓶身，整箱囤货更划算',
    image: '/images/water3.jpg',
  },
  {
    id: 'water-4',
    name: '仙女水（蓝瓶）',
    spec: '550ml×24瓶/箱',
    price: 48,
    unit: '箱',
    description: '蓝色瓶身，整箱囤货更划算',
    image: '/images/water4.jpg',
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
  '城关镇', '玉都镇', '高平镇', '荔堡镇', '王村镇',
  '窑店镇', '飞云镇', '丰台镇', '党原镇', '汭丰镇',
  '太平镇', '罗汉洞乡', '泾明乡', '红河乡',
];

export const ORDER_STATUS_TABS = [
  { key: 'all', label: '全部' },
  { key: 'pending', label: '待配送' },
  { key: 'delivering', label: '配送中' },
  { key: 'completed', label: '已完成' },
  { key: 'cancelled', label: '已取消' },
] as const;
