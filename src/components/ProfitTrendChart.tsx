import React, { useState } from 'react';
import {
  ResponsiveContainer,
  ComposedChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { MonthlyTrendPoint } from '../types/finance';
import { formatCurrency, formatNumber, formatPercent, formatSignedCurrency } from '../utils/format';

type ChartTab = 'op' | 'revenue' | 'cost';

interface ProfitTrendChartProps {
  data: MonthlyTrendPoint[];
  departmentLabel: string;
}

interface TooltipPayloadItem {
  dataKey?: string;
  name?: string;
  value?: number;
  color?: string;
  payload?: MonthlyTrendPoint;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: TooltipPayloadItem[];
  label?: string;
  activeTab: ChartTab;
}

const CustomTooltip: React.FC<CustomTooltipProps> = ({ active, payload, label, activeTab }) => {
  if (!active || !payload || payload.length === 0) return null;
  const point = payload[0]?.payload;
  if (!point) return null;

  const budget =
    activeTab === 'op'
      ? point.opBudget
      : activeTab === 'revenue'
      ? point.revenueBudget
      : point.costBudget;
  const actual =
    activeTab === 'op'
      ? point.opActual
      : activeTab === 'revenue'
      ? point.revenueActual
      : point.costActual;
  const rate =
    activeTab === 'op'
      ? point.opRate
      : activeTab === 'revenue'
      ? point.revenueRate
      : point.costRate;
  const diff = actual - budget;
  const rateLabel = activeTab === 'cost' ? '집행률' : '달성률';

  return (
    <div className="rounded-xl border border-slate-200 bg-white/95 p-3.5 text-xs shadow-lg backdrop-blur-xs">
      <div className="mb-2 border-b border-slate-100 pb-1.5 font-bold text-slate-900">
        {label} 실적 요약
      </div>
      <div className="space-y-1.5 tabular-nums">
        <div className="flex items-center justify-between gap-6">
          <span className="flex items-center gap-1.5 text-slate-500">
            <span className="h-2.5 w-2.5 rounded-xs bg-[#003B7A]" />
            예산(목표)
          </span>
          <span className="font-semibold text-slate-800">{formatCurrency(budget)}</span>
        </div>
        <div className="flex items-center justify-between gap-6">
          <span className="flex items-center gap-1.5 text-slate-500">
            <span className="h-2.5 w-2.5 rounded-xs bg-[#1A73E8]" />
            실적
          </span>
          <span className="font-bold text-slate-900">{formatCurrency(actual)}</span>
        </div>
        <div className="flex items-center justify-between gap-6">
          <span className="text-slate-500">차이(실적-예산)</span>
          <span
            className={`font-bold ${
              activeTab === 'cost'
                ? diff > 0
                  ? 'text-[#EF4444]'
                  : 'text-[#10B981]'
                : diff >= 0
                ? 'text-[#10B981]'
                : 'text-[#EF4444]'
            }`}
          >
            {formatSignedCurrency(diff)}
          </span>
        </div>
        <div className="flex items-center justify-between gap-6 border-t border-slate-100 pt-1.5">
          <span className="flex items-center gap-1.5 text-slate-500">
            <span className="h-2 w-2 rounded-full bg-[#F59E0B]" />
            {rateLabel}
          </span>
          <span className="font-bold text-[#F59E0B]">{formatPercent(rate)}</span>
        </div>
      </div>
    </div>
  );
};

export const ProfitTrendChart: React.FC<ProfitTrendChartProps> = ({ data, departmentLabel }) => {
  const [activeTab, setActiveTab] = useState<ChartTab>('op');

  const config: Record<
    ChartTab,
    {
      label: string;
      budgetKey: keyof MonthlyTrendPoint;
      actualKey: keyof MonthlyTrendPoint;
      rateKey: keyof MonthlyTrendPoint;
      budgetName: string;
      actualName: string;
      rateName: string;
    }
  > = {
    op: {
      label: '영업이익 추이',
      budgetKey: 'opBudget',
      actualKey: 'opActual',
      rateKey: 'opRate',
      budgetName: '목표 영업이익',
      actualName: '실적 영업이익',
      rateName: '달성률(%)',
    },
    revenue: {
      label: '매출 추이',
      budgetKey: 'revenueBudget',
      actualKey: 'revenueActual',
      rateKey: 'revenueRate',
      budgetName: '목표 매출',
      actualName: '실적 매출',
      rateName: '달성률(%)',
    },
    cost: {
      label: '비용 집행 추이',
      budgetKey: 'costBudget',
      actualKey: 'costActual',
      rateKey: 'costRate',
      budgetName: '비용 예산',
      actualName: '비용 집행실적',
      rateName: '집행률(%)',
    },
  };

  const current = config[activeTab];

  return (
    <section className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-xs">
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-bold text-slate-900">월별 예산 vs 실적 손익 추이</h2>
          <p className="text-xs text-slate-500">
            {departmentLabel} 기준 · 단위: 백만원 (우측 축: {current.rateName})
          </p>
        </div>

        {/* 탭 전환 */}
        <div className="inline-flex rounded-lg bg-[#F5F7FA] p-1 ring-1 ring-slate-200/70">
          {(['op', 'revenue', 'cost'] as ChartTab[]).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setActiveTab(tab)}
              className={`cursor-pointer rounded-md px-3 py-1.5 text-xs font-semibold transition ${
                activeTab === tab
                  ? 'bg-[#003B7A] text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {config[tab].label}
            </button>
          ))}
        </div>
      </div>

      <div className="h-[300px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={data} margin={{ top: 10, right: 8, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
            <XAxis
              dataKey="label"
              tick={{ fontSize: 12, fill: '#64748B' }}
              axisLine={{ stroke: '#CBD5E1' }}
              tickLine={false}
            />
            <YAxis
              yAxisId="left"
              tick={{ fontSize: 11, fill: '#64748B' }}
              axisLine={false}
              tickLine={false}
              tickFormatter={(v: number) => formatNumber(v)}
            />
            <YAxis
              yAxisId="right"
              orientation="right"
              tick={{ fontSize: 11, fill: '#D97706' }}
              axisLine={false}
              tickLine={false}
              domain={[60, 130]}
              tickFormatter={(v: number) => `${v}%`}
            />
            <Tooltip content={<CustomTooltip activeTab={activeTab} />} />
            <Legend
              wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }}
              iconType="circle"
            />
            <Bar
              yAxisId="left"
              dataKey={current.budgetKey}
              name={current.budgetName}
              fill="#003B7A"
              radius={[4, 4, 0, 0]}
              maxBarSize={22}
            />
            <Bar
              yAxisId="left"
              dataKey={current.actualKey}
              name={current.actualName}
              fill="#1A73E8"
              radius={[4, 4, 0, 0]}
              maxBarSize={22}
            />
            <Line
              yAxisId="right"
              type="monotone"
              dataKey={current.rateKey}
              name={current.rateName}
              stroke="#F59E0B"
              strokeWidth={2.5}
              dot={{ r: 3.5, fill: '#F59E0B', strokeWidth: 2, stroke: '#FFFFFF' }}
              activeDot={{ r: 5 }}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
};
