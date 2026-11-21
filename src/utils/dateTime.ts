import { useEffect, useState } from 'react';
import { toPersianDigits } from './validators';

export interface SystemDateTimeSnapshot {
  date: string; // e.g., ۱۴۰۵/۰۸/۲۷
  time: string; // e.g., ۰۹:۴۷:۱۲
  timeShort: string; // e.g., ۰۹:۴۷
  weekday: string; // e.g., چهارشنبه
  fullDateLabel: string; // e.g., چهارشنبه ۲۷ آبان ۱۴۰۵
  dateTimeCompact: string; // e.g., ۱۴۰۵/۰۸/۲۷ · ۰۹:۴۷
}

function getPart(parts: Intl.DateTimeFormatPart[], type: Intl.DateTimeFormatPartTypes): string {
  return parts.find((p) => p.type === type)?.value || '';
}

export function getSystemDateTimeSnapshot(now: Date = new Date()): SystemDateTimeSnapshot {
  try {
    const numFmt = new Intl.DateTimeFormat('fa-IR-u-ca-persian', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hourCycle: 'h23',
    });
    const numParts = numFmt.formatToParts(now);
    const year = toPersianDigits(getPart(numParts, 'year'));
    const month = toPersianDigits(getPart(numParts, 'month').padStart(2, '۰'));
    const day = toPersianDigits(getPart(numParts, 'day').padStart(2, '۰'));
    const rawHour = toPersianDigits(getPart(numParts, 'hour').padStart(2, '۰'));
    const hour = rawHour === '۲۴' ? '۰۰' : rawHour;
    const minute = toPersianDigits(getPart(numParts, 'minute').padStart(2, '۰'));
    const second = toPersianDigits(getPart(numParts, 'second').padStart(2, '۰'));

    const textFmt = new Intl.DateTimeFormat('fa-IR-u-ca-persian', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
    const textParts = textFmt.formatToParts(now);
    const weekday = getPart(textParts, 'weekday');
    const dayText = toPersianDigits(getPart(textParts, 'day'));
    const monthName = getPart(textParts, 'month');
    const yearText = toPersianDigits(getPart(textParts, 'year'));

    const date = year && month && day ? `${year}/${month}/${day}` : '۱۴۰۵/۰۸/۲۶';
    const timeShort = hour && minute ? `${hour}:${minute}` : '۰۰:۰۰';
    const time = second ? `${timeShort}:${second}` : `${timeShort}:۰۰`;
    const fullDateLabel =
      weekday && dayText && monthName && yearText
        ? `${weekday} ${dayText} ${monthName} ${yearText}`
        : date;

    return {
      date,
      time,
      timeShort,
      weekday: weekday || '',
      fullDateLabel,
      dateTimeCompact: `${date} · ${timeShort}`,
    };
  } catch {
    const hh = toPersianDigits(String(now.getHours()).padStart(2, '0'));
    const mm = toPersianDigits(String(now.getMinutes()).padStart(2, '0'));
    const ss = toPersianDigits(String(now.getSeconds()).padStart(2, '0'));
    return {
      date: '۱۴۰۵/۰۸/۲۶',
      time: `${hh}:${mm}:${ss}`,
      timeShort: `${hh}:${mm}`,
      weekday: '',
      fullDateLabel: '۱۴۰۵/۰۸/۲۶',
      dateTimeCompact: `۱۴۰۵/۰۸/۲۶ · ${hh}:${mm}`,
    };
  }
}

export function getSystemDatePersian(now: Date = new Date()): string {
  return getSystemDateTimeSnapshot(now).date;
}

export function getSystemTimePersian(now: Date = new Date()): string {
  return getSystemDateTimeSnapshot(now).timeShort;
}

export function useLiveSystemDateTime(): SystemDateTimeSnapshot {
  const [snapshot, setSnapshot] = useState<SystemDateTimeSnapshot>(() =>
    getSystemDateTimeSnapshot()
  );

  useEffect(() => {
    const timer = window.setInterval(() => {
      setSnapshot(getSystemDateTimeSnapshot());
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  return snapshot;
}
