import React, { useMemo } from 'react';
import { toPersianDigits } from '../utils/validators';

interface CaseBarcodeProps {
  value: string;
  label?: string;
  height?: number;
  className?: string;
}

const PERSIAN_TO_LATIN_DIGITS: Record<string, string> = {
  '۰': '0',
  '۱': '1',
  '۲': '2',
  '۳': '3',
  '۴': '4',
  '۵': '5',
  '۶': '6',
  '۷': '7',
  '۸': '8',
  '۹': '9',
  '٠': '0',
  '١': '1',
  '٢': '2',
  '٣': '3',
  '٤': '4',
  '٥': '5',
  '٦': '6',
  '٧': '7',
  '٨': '8',
  '٩': '9',
};

// Standard Code 39 encoding table (n = narrow, w = wide; alternating bar/space starting with bar)
const CODE39_MAP: Record<string, string> = {
  '0': 'nnnwwnwnn',
  '1': 'wnnwnnnnw',
  '2': 'nnwwnnnnw',
  '3': 'wnwwnnnnn',
  '4': 'nnnwwnnnw',
  '5': 'wnnwwnnnn',
  '6': 'nnwwwnnnn',
  '7': 'nnnwnnwnw',
  '8': 'wnnwnnwnn',
  '9': 'nnwwnnwnn',
  A: 'wnnnnwnnw',
  B: 'nnwnnwnnw',
  C: 'wnwnnwnnn',
  D: 'nnnnwwnnw',
  E: 'wnnnwwnnn',
  F: 'nnwnwwnnn',
  G: 'nnnnnwwnw',
  H: 'wnnnnwwnn',
  I: 'nnwnnwwnn',
  J: 'nnnnwwwnn',
  K: 'wnnnnnnww',
  L: 'nnwnnnnww',
  M: 'wnwnnnnwn',
  N: 'nnnnwnnww',
  O: 'wnnnwnnwn',
  P: 'nnwnwnnwn',
  Q: 'nnnnnnwww',
  R: 'wnnnnnwwn',
  S: 'nnwnnnwwn',
  T: 'nnnnwnwwn',
  U: 'wwnnnnnnw',
  V: 'nwwnnnnnw',
  W: 'wwwnnnnnn',
  X: 'nwnnwnnnw',
  Y: 'wwnnwnnnn',
  Z: 'nwwnwnnnn',
  '-': 'nwnnnnwnw',
  '.': 'wwnnnnwnn',
  ' ': 'nwwnnnwnn',
  '*': 'nwnnwnwnn',
};

function normalizeForCode39(raw: string): string {
  const converted = raw
    .split('')
    .map((ch) => PERSIAN_TO_LATIN_DIGITS[ch] ?? ch)
    .join('')
    .toUpperCase()
    .replace(/[^0-9A-Z.-]/g, '');

  const cleaned = converted.length > 0 ? converted.slice(0, 26) : 'STC43128014050825';
  return `*${cleaned}*`;
}

/**
 * Crisp vector Code-39 linear barcode tailored for official Faraja A4 administrative documents.
 * Renders cleanly in browser print and html-to-image PDF exports without external fonts or assets.
 */
export const CaseBarcode: React.FC<CaseBarcodeProps> = ({
  value,
  label,
  height = 28,
  className = '',
}) => {
  const { bars, totalWidth, displayValue } = useMemo(() => {
    const encodedStr = normalizeForCode39(value);
    const narrow = 1;
    const wide = 2.4;
    const quietZone = 8;
    let cursor = quietZone;
    const rects: Array<{ x: number; width: number }> = [];

    for (let c = 0; c < encodedStr.length; c++) {
      const pattern = CODE39_MAP[encodedStr[c]] || CODE39_MAP['-'];
      for (let i = 0; i < pattern.length; i++) {
        const w = pattern[i] === 'w' ? wide : narrow;
        if (i % 2 === 0) {
          rects.push({ x: cursor, width: w });
        }
        cursor += w;
      }
      // Inter-character narrow gap
      cursor += narrow;
    }

    return {
      bars: rects,
      totalWidth: cursor + quietZone,
      displayValue: encodedStr.slice(1, -1),
    };
  }, [value]);

  return (
    <div className={`flex flex-col items-center justify-center ${className}`}>
      {label && (
        <span className="mb-0.5 text-[8px] font-bold text-slate-600">{label}</span>
      )}
      <svg
        viewBox={`0 0 ${totalWidth} ${height}`}
        preserveAspectRatio="none"
        className="w-full"
        style={{ height: `${height}px` }}
        role="img"
        aria-label={`بارکد اختصاصی پرونده ${value}`}
      >
        <rect x={0} y={0} width={totalWidth} height={height} fill="#FFFFFF" />
        {bars.map((bar, idx) => (
          <rect
            key={idx}
            x={bar.x}
            y={0}
            width={bar.width}
            height={height}
            fill="#0F172A"
          />
        ))}
      </svg>
      <span
        dir="ltr"
        className="tabular-nums mt-0.5 font-mono text-[8.5px] font-bold tracking-[0.14em] text-slate-800"
      >
        {toPersianDigits(displayValue)}
      </span>
    </div>
  );
};
