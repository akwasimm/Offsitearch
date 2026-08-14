import type { AttendanceRecord, Holiday } from '../../../lib/types';
import { ATTENDANCE_STATUS_META } from '../../../lib/constants';
import { buildMonthGrid, toISODate, WEEKDAYS } from '../../../lib/date';

interface MonthCalendarProps {
  year: number;
  month: number;
  records: AttendanceRecord[];
  holidays: Holiday[];
}

export function MonthCalendar({ year, month, records, holidays }: MonthCalendarProps) {
  const cells = buildMonthGrid(year, month);
  const todayISO = toISODate(new Date());
  const recordsByDate = new Map(records.map((r) => [r.date, r]));
  const holidaysByDate = new Map(holidays.map((h) => [h.date, h]));

  return (
    <div className="rounded-xl border border-gray-200 bg-card shadow-sm">
      <div className="grid grid-cols-7 border-b border-gray-200">
        {WEEKDAYS.map((day) => (
          <div key={day} className="px-2 py-2 text-center text-xs font-semibold uppercase tracking-wide text-text-secondary">
            {day}
          </div>
        ))}
      </div>
      <div className="grid grid-cols-7">
        {cells.map(({ date, inMonth }, index) => {
          const iso = toISODate(date);
          const record = recordsByDate.get(iso);
          const holiday = holidaysByDate.get(iso);
          const isWeekend = date.getDay() === 0 || date.getDay() === 6;
          const isToday = iso === todayISO;
          const meta = record ? ATTENDANCE_STATUS_META[record.status] : null;

          return (
            <div
              key={index}
              className={`min-h-[4.5rem] border-b border-r border-gray-100 p-2 ${
                !inMonth ? 'bg-gray-50/50' : holiday ? 'bg-indigo-50/60' : isWeekend ? 'bg-gray-50/70' : ''
              }`}
            >
              <div className="flex items-center justify-between">
                <span
                  className={`text-xs font-medium ${
                    isToday
                      ? 'flex h-5 w-5 items-center justify-center rounded-full bg-primary text-white'
                      : inMonth
                        ? 'text-text'
                        : 'text-text-secondary/50'
                  }`}
                >
                  {date.getDate()}
                </span>
                {meta && <span className={`h-2 w-2 rounded-full ${meta.dot}`} title={meta.label} />}
              </div>
              {holiday && (
                <p className="mt-1 truncate text-[10px] font-medium text-indigo-600" title={holiday.name}>
                  {holiday.name}
                </p>
              )}
              {record && (
                <p className="mt-1 truncate text-[10px] text-text-secondary">
                  {meta?.label}
                  {record.check_in_time && ` · ${new Date(record.check_in_time).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}`}
                </p>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
