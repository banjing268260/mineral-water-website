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
  return `¥${price % 1 === 0 ? price.toFixed(0) : price.toFixed(1)}`;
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
