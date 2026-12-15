import React from 'react';
import { Wallet, TrendingUp, PiggyBank, ShieldAlert, ArrowUpRight, ArrowDownRight } from 'lucide-react';
import { KpiSummary, RiskLevel } from '../types/finance';
import { formatCurrency, formatPercent, formatSignedCurrency } from '../utils/format';

interface KpiCardsProps {
  kpi: KpiSummary;
  onSelectRiskFilter: (level: RiskLevel | 'all') => void;
}

export const KpiCards: React.FC<KpiCardsProps> = ({ kpi, onSelectRiskFilter }) => {
  const costBadgeStyle =
    kpi.costStatus === '초과'
      ? 'bg-red-50 text-[#EF4444] ring-red-200'
      : kpi.costStatus === '주의'
      ? 'bg-amber-50 text-[#F59E0B] ring-amber-200'
      : 'bg-emerald-50 text-[#10B981] ring-emerald-200';

  const costBarColor =
    kpi.costStatus === '초과'
      ? 'bg-[#EF4444]'
      : kpi.costStatus === '주의'
      ? 'bg-[#F59E0B]'
      : 'bg-[#10B981]';

  const progressWidth = Math.min(Math.max(kpi.totalCostRate, 0), 100);

  return (
    <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {/* 1. 총 비용 예산 집행 현황 */}
      <div className="flex flex-col justify-between rounded-xl border border-slate-200/80 bg-white p-5 shadow-xs transition hover:border-slate-300">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#003B7A]/10 text-[#003B7A]">
              <Wallet className="h-4 w-4" />
            </span>
            <span className="text-xs font-semibold text-slate-500">총 비용 예산 집행 현황</span>
          </div>
          <span
            className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ring-1 ${costBadgeStyle}`}
          >
            {kpi.costStatus}
          </span>
        </div>

        <div className="mt-3">
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-2xl font-bold tracking-tight text-slate-900 tabular-nums">
              {formatPercent(kpi.totalCostRate)}
            </span>
            <span className="text-xs font-medium text-slate-500 tabular-nums">
              잔여{' '}
              <strong
                className={
                  kpi.remainingCostBudget < 0 ? 'text-[#EF4444]' : 'text-slate-700'
                }
              >
                {formatCurrency(kpi.remainingCostBudget)}
              </strong>
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            집행 <strong className="text-slate-800">{formatCurrency(kpi.totalCostActual)}</strong> / 예산{' '}
            {formatCurrency(kpi.totalCostBudget)}
          </p>
        </div>

        <div className="mt-3.5">
          <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className={`h-full rounded-full transition-all duration-500 ${costBarColor}`}
              style={{ width: `${progressWidth}%` }}
            />
          </div>
        </div>
      </div>

      {/* 2. 누적 매출액 달성 현황 */}
      <div className="flex flex-col justify-between rounded-xl border border-slate-200/80 bg-white p-5 shadow-xs transition hover:border-slate-300">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#1A73E8]/10 text-[#1A73E8]">
              <TrendingUp className="h-4 w-4" />
            </span>
            <span className="text-xs font-semibold text-slate-500">누적 매출액 달성 현황</span>
          </div>
          <span
            className={`inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-[11px] font-bold tabular-nums ${
              kpi.revenueVariance >= 0
                ? 'bg-emerald-50 text-[#10B981]'
                : 'bg-red-50 text-[#EF4444]'
            }`}
          >
            {kpi.revenueVariance >= 0 ? (
              <ArrowUpRight className="h-3 w-3" />
            ) : (
              <ArrowDownRight className="h-3 w-3" />
            )}
            {formatPercent(kpi.totalRevenueRate)}
          </span>
        </div>

        <div className="mt-3">
          <div className="text-2xl font-bold tracking-tight text-slate-900 tabular-nums">
            {formatCurrency(kpi.totalRevenueActual)}
          </div>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            목표 매출 {formatCurrency(kpi.totalRevenueBudget)}
          </p>
        </div>

        <div className="mt-3.5 flex items-center justify-between border-t border-slate-100 pt-2.5 text-xs">
          <span className="text-slate-500">목표 대비 증감</span>
          <span
            className={`font-bold tabular-nums ${
              kpi.revenueVariance >= 0 ? 'text-[#10B981]' : 'text-[#EF4444]'
            }`}
          >
            {formatSignedCurrency(kpi.revenueVariance)}
          </span>
        </div>
      </div>

      {/* 3. 영업이익 달성 현황 */}
      <div className="flex flex-col justify-between rounded-xl border border-slate-200/80 bg-white p-5 shadow-xs transition hover:border-slate-300">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500/10 text-[#10B981]">
              <PiggyBank className="h-4 w-4" />
            </span>
            <span className="text-xs font-semibold text-slate-500">영업이익 달성 현황</span>
          </div>
          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-bold text-slate-700 tabular-nums">
            이익률 {formatPercent(kpi.opMargin)}
          </span>
        </div>

        <div className="mt-3">
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-bold tracking-tight text-slate-900 tabular-nums">
              {formatCurrency(kpi.totalOpActual)}
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            목표 영업이익 {formatCurrency(kpi.totalOpBudget)}
          </p>
        </div>

        <div className="mt-3.5 flex items-center justify-between border-t border-slate-100 pt-2.5 text-xs">
          <span className="text-slate-500">
            달성률 <strong className="text-slate-800 tabular-nums">{formatPercent(kpi.totalOpRate)}</strong>
          </span>
          <span
            className={`font-bold tabular-nums ${
              kpi.opVariance >= 0 ? 'text-[#10B981]' : 'text-[#EF4444]'
            }`}
          >
            {formatSignedCurrency(kpi.opVariance)}
          </span>
        </div>
      </div>

      {/* 4. 리스크 감지 요약 */}
      <div className="flex flex-col justify-between rounded-xl border border-slate-200/80 bg-white p-5 shadow-xs transition hover:border-slate-300">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-red-500/10 text-[#EF4444]">
              <ShieldAlert className="h-4 w-4" />
            </span>
            <span className="text-xs font-semibold text-slate-500">리스크 감지 요약</span>
          </div>
          <button
            type="button"
            onClick={() => onSelectRiskFilter('all')}
            className="cursor-pointer text-[11px] font-semibold text-[#1A73E8] hover:underline"
          >
            전체 보기 →
          </button>
        </div>

        <div className="mt-3 grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={() => onSelectRiskFilter('danger')}
            className="group cursor-pointer rounded-lg border border-red-100 bg-red-50/70 p-2.5 text-left transition hover:border-red-300 hover:bg-red-50"
          >
            <div className="text-[11px] font-semibold text-red-600">위험</div>
            <div className="mt-0.5 text-xl font-bold text-[#EF4444] tabular-nums">
              {kpi.dangerCount}
              <span className="ml-0.5 text-xs font-medium">건</span>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onSelectRiskFilter('warning')}
            className="group cursor-pointer rounded-lg border border-amber-100 bg-amber-50/70 p-2.5 text-left transition hover:border-amber-300 hover:bg-amber-50"
          >
            <div className="text-[11px] font-semibold text-amber-700">주의</div>
            <div className="mt-0.5 text-xl font-bold text-[#F59E0B] tabular-nums">
              {kpi.warningCount}
              <span className="ml-0.5 text-xs font-medium">건</span>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onSelectRiskFilter('underutilized')}
            className="group cursor-pointer rounded-lg border border-blue-100 bg-blue-50/70 p-2.5 text-left transition hover:border-blue-300 hover:bg-blue-50"
          >
            <div className="text-[11px] font-semibold text-[#1A73E8]">불용·부진</div>
            <div className="mt-0.5 text-xl font-bold text-[#1A73E8] tabular-nums">
              {kpi.underutilizedCount}
              <span className="ml-0.5 text-xs font-medium">건</span>
            </div>
          </button>
        </div>

        <p className="mt-2.5 text-[11px] text-slate-400">
          항목 클릭 시 하단 리스크 상세 섹션으로 이동합니다.
        </p>
      </div>
    </section>
  );
};
