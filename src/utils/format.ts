export function formatNumber(value: number, decimals = 0): string {
  if (!Number.isFinite(value)) return '0';
  return value.toLocaleString('ko-KR', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

export function formatCurrency(value: number, showUnit = true): string {
  const formatted = formatNumber(Math.round(value));
  return showUnit ? `${formatted} 백만원` : formatted;
}

export function formatSignedCurrency(value: number, showUnit = true): string {
  const rounded = Math.round(value);
  const sign = rounded > 0 ? '+' : '';
  const formatted = `${sign}${formatNumber(rounded)}`;
  return showUnit ? `${formatted} 백만원` : formatted;
}

export function formatPercent(value: number, decimals = 1): string {
  if (!Number.isFinite(value)) return '0.0%';
  return `${value.toFixed(decimals)}%`;
}

export function formatYearMonth(year: number, month: number): string {
  return `${year}년 ${String(month).padStart(2, '0')}월`;
}
