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
