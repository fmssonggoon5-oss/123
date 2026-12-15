import React, { useMemo, useState } from 'react';
import { Search, Filter } from 'lucide-react';
import { AccountSummaryRow, RiskLevel } from '../types/finance';
import { formatNumber, formatPercent } from '../utils/format';

interface AccountComparisonTableProps {
  rows: AccountSummaryRow[];
  periodLabel: string;
}

const RISK_BADGE_MAP: Record<RiskLevel, { label: string; className: string }> = {
  danger: {
    label: '위험',
    className: 'bg-red-50 text-[#EF4444] ring-1 ring-red-200',
  },
  warning: {
    label: '주의',
    className: 'bg-amber-50 text-[#F59E0B] ring-1 ring-amber-200',
  },
  underutilized: {
    label: '불용/부진',
    className: 'bg-blue-50 text-[#1A73E8] ring-1 ring-blue-200',
  },
  normal: {
    label: '정상',
    className: 'bg-emerald-50 text-[#10B981] ring-1 ring-emerald-200',
  },
};

export const AccountComparisonTable: React.FC<AccountComparisonTableProps> = ({
  rows,
  periodLabel,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [riskOnly, setRiskOnly] = useState(false);

  const filteredRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return rows.filter((row) => {
      if (riskOnly && row.riskLevel === 'normal') return false;
      if (!q) return true;
      return (
        row.account.toLowerCase().includes(q) ||
        row.department.toLowerCase().includes(q) ||
        row.category.toLowerCase().includes(q)
      );
    });
  }, [rows, searchQuery, riskOnly]);

  return (
    <section className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-xs">
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-bold text-slate-900">
            계정과목별 예산 대비 실적 상세 ({periodLabel})
          </h2>
          <p className="text-xs text-slate-500">
            총 {filteredRows.length}개 계정 표시 · 단위: 백만원
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* 검색창 */}
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="계정과목·부서·분류 검색"
              className="h-8.5 w-48 rounded-lg border border-slate-200 bg-slate-50 pl-8 pr-3 text-xs text-slate-800 placeholder:text-slate-400 focus:border-[#1A73E8] focus:bg-white focus:outline-none sm:w-56"
            />
          </div>

          {/* 위험 항목만 보기 토글 */}
          <button
            type="button"
            onClick={() => setRiskOnly((prev) => !prev)}
            className={`inline-flex h-8.5 cursor-pointer items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold transition ${
              riskOnly
                ? 'border-[#EF4444] bg-red-50 text-[#EF4444]'
                : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
            }`}
          >
            <Filter className="h-3.5 w-3.5" />
            <span>위험 항목만 보기</span>
          </button>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[720px] border-collapse text-left text-xs">
          <thead>
            <tr className="border-y border-slate-200 bg-[#F5F7FA] text-[11px] font-semibold uppercase tracking-wide text-slate-500">
              <th className="px-3 py-2.5">분류</th>
              <th className="px-3 py-2.5">계정과목</th>
              <th className="px-3 py-2.5">부서</th>
              <th className="px-3 py-2.5 text-right">당월 예산</th>
              <th className="px-3 py-2.5 text-right">당월 실적</th>
              <th className="px-3 py-2.5 text-right">증감액(차이)</th>
              <th className="px-3 py-2.5 text-right">집행률(%)</th>
              <th className="px-3 py-2.5 text-center">리스크 등급</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filteredRows.length === 0 ? (
              <tr>
                <td colSpan={8} className="py-10 text-center text-slate-400">
                  조건에 해당하는 계정과목이 없습니다.
                </td>
              </tr>
            ) : (
              filteredRows.map((row) => {
                const isCost = row.category !== '매출';
                const isOverrun = isCost && row.monthVariance > 0;
                const isRevenueShortfall = !isCost && row.monthVariance < 0;
                const badge = RISK_BADGE_MAP[row.riskLevel];

                const categoryChip =
                  row.category === '매출'
                    ? 'bg-blue-50 text-[#1A73E8]'
                    : row.category === '원가'
                    ? 'bg-slate-100 text-slate-700'
                    : 'bg-indigo-50 text-[#003B7A]';

                return (
                  <tr
                    key={row.key}
                    className={`transition hover:bg-slate-50/90 ${
                      row.riskLevel === 'danger' ? 'bg-red-50/25' : ''
                    }`}
                  >
                    <td className="px-3 py-3">
                      <span
                        className={`inline-block rounded px-2 py-0.5 text-[11px] font-semibold ${categoryChip}`}
                      >
                        {row.category}
                      </span>
                    </td>
                    <td className="px-3 py-3 font-semibold text-slate-900">{row.account}</td>
                    <td className="px-3 py-3 text-slate-600">{row.department}</td>
                    <td className="px-3 py-3 text-right text-slate-600 tabular-nums">
                      {formatNumber(row.monthBudget)}
                    </td>
                    <td className="px-3 py-3 text-right font-semibold text-slate-900 tabular-nums">
                      {formatNumber(row.monthActual)}
                    </td>
                    <td className="px-3 py-3 text-right font-bold tabular-nums">
                      {isOverrun ? (
                        <span className="text-[#EF4444]">
                          +{formatNumber(row.monthVariance)} 초과
                        </span>
                      ) : isRevenueShortfall ? (
                        <span className="text-[#EF4444]">
                          {formatNumber(row.monthVariance)} 미달
                        </span>
                      ) : row.monthVariance > 0 ? (
                        <span className="text-[#10B981]">+{formatNumber(row.monthVariance)}</span>
                      ) : (
                        <span className="text-[#10B981]">{formatNumber(row.monthVariance)}</span>
                      )}
                    </td>
                    <td className="px-3 py-3 text-right font-bold tabular-nums">
                      <span
                        className={
                          row.riskLevel === 'danger'
                            ? 'text-[#EF4444]'
                            : row.riskLevel === 'warning'
                            ? 'text-[#F59E0B]'
                            : row.riskLevel === 'underutilized'
                            ? 'text-[#1A73E8]'
                            : 'text-slate-800'
                        }
                      >
                        {formatPercent(row.executionRate)}
                      </span>
                    </td>
                    <td className="px-3 py-3 text-center">
                      <span
                        title={row.riskReason}
                        className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-bold ${badge.className}`}
                      >
                        {badge.label}
                      </span>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
};
