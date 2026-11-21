import React from 'react';
import { CalendarDays, Clock } from 'lucide-react';
import { useLiveSystemDateTime } from '../utils/dateTime';

interface SystemDateTimeBadgeProps {
  variant?: 'darkHeader' | 'lightBar';
  compact?: boolean;
  className?: string;
}

export const SystemDateTimeBadge: React.FC<SystemDateTimeBadgeProps> = ({
  variant = 'darkHeader',
  compact = false,
  className = '',
}) => {
  const { date, time, fullDateLabel } = useLiveSystemDateTime();

  const wrapperCls =
    variant === 'darkHeader'
      ? 'border-white/20 bg-blue-950/35 text-white'
      : 'border-slate-200 bg-slate-50 text-slate-700';

  const iconCls = variant === 'darkHeader' ? 'text-blue-200' : 'text-blue-600';
  const dividerCls = variant === 'darkHeader' ? 'bg-white/25' : 'bg-slate-300';

  return (
    <div
      className={`inline-flex items-center gap-2 rounded-xl border px-2.5 py-1.5 text-[11px] font-bold backdrop-blur-xs ${wrapperCls} ${className}`}
      title="تاریخ و ساعت رسمی سامانه"
    >
      <span className="flex items-center gap-1">
        <CalendarDays className={`h-3.5 w-3.5 shrink-0 ${iconCls}`} />
        <span className="tabular-nums hidden md:inline">{compact ? date : fullDateLabel}</span>
        <span className="tabular-nums md:hidden">{date}</span>
      </span>
      <span className={`h-3 w-px shrink-0 ${dividerCls}`} aria-hidden="true" />
      <span className="flex items-center gap-1">
        <Clock className={`h-3.5 w-3.5 shrink-0 ${iconCls}`} />
        <span className="tabular-nums" dir="ltr">
          {time}
        </span>
      </span>
    </div>
  );
};
