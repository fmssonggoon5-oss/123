import React, { useState } from 'react';
import {
  AlertOctagon,
  AlertTriangle,
  Info,
  Settings,
  RotateCcw,
  X,
} from 'lucide-react';
import { AccountSummaryRow, RiskLevel, RiskThresholds } from '../types/finance';
import { DEFAULT_RISK_THRESHOLDS } from '../utils/analytics';
import { formatCurrency, formatPercent } from '../utils/format';

interface RiskManagementSectionProps {
  rows: AccountSummaryRow[];
  thresholds: RiskThresholds;
  onChangeThresholds: (next: RiskThresholds) => void;
  activeFilter: RiskLevel | 'all';
  onChangeFilter: (filter: RiskLevel | 'all') => void;
}

export const RiskManagementSection: React.FC<RiskManagementSectionProps> = ({
  rows,
  thresholds,
  onChangeThresholds,
  activeFilter,
  onChangeFilter,
}) => {
  const [showSettings, setShowSettings] = useState(false);

  const dangerRows = rows.filter((r) => r.riskLevel === 'danger');
  const warningRows = rows.filter((r) => r.riskLevel === 'warning');
  const underutilizedRows = rows.filter((r) => r.riskLevel === 'underutilized');

  const showDanger = activeFilter === 'all' || activeFilter === 'danger';
  const showWarning = activeFilter === 'all' || activeFilter === 'warning';
  const showUnderutilized = activeFilter === 'all' || activeFilter === 'underutilized';

  return (
    <section
      id="risk-management-section"
      className="scroll-mt-20 rounded-xl border border-slate-200/80 bg-white p-5 shadow-xs"
    >
      {/* 상단 헤더 & 임계치 설정 버튼 */}
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-bold text-slate-900">
            예산 초과 및 위험 관리 현황 (Risk Management)
          </h2>
          <p className="text-xs text-slate-500">
            자동 규칙 엔진 기준: 위험 &gt;{thresholds.dangerRate}% · 주의 {thresholds.warningRate}%~
            {thresholds.dangerRate}% · 불용 &lt;{thresholds.underutilizedCostRate}% / 매출부진 &lt;
            {thresholds.lowRevenueRate}%
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* 필터 칩 */}
          <div className="inline-flex rounded-lg bg-[#F5F7FA] p-0.5 text-xs ring-1 ring-slate-200/70">
            {(
              [
                { id: 'all', label: '전체' },
                { id: 'danger', label: `위험(${dangerRows.length})` },
                { id: 'warning', label: `주의(${warningRows.length})` },
                { id: 'underutilized', label: `불용·부진(${underutilizedRows.length})` },
              ] as { id: RiskLevel | 'all'; label: string }[]
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => onChangeFilter(tab.id)}
                className={`cursor-pointer rounded-md px-2.5 py-1 text-[11px] font-semibold transition ${
                  activeFilter === tab.id
                    ? 'bg-white text-slate-900 shadow-2xs ring-1 ring-slate-200'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* 톱니바퀴 임계치 설정 버튼 */}
          <button
            type="button"
            onClick={() => setShowSettings((prev) => !prev)}
            className={`inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 text-xs font-semibold transition ${
              showSettings
                ? 'border-[#003B7A] bg-[#003B7A] text-white'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            <Settings className="h-3.5 w-3.5" />
            <span>리스크 임계치 설정</span>
          </button>
        </div>
      </div>

      {/* 임계치 설정 인라인 패널 */}
      {showSettings && (
        <div className="mb-5 rounded-xl border border-[#003B7A]/20 bg-[#F5F7FA] p-4">
          <div className="mb-3 flex items-center justify-between">
            <span className="text-xs font-bold text-[#003B7A]">
              리스크 자동 감지 임계치 실시간 조정
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onChangeThresholds(DEFAULT_RISK_THRESHOLDS)}
                className="inline-flex cursor-pointer items-center gap-1 rounded-md bg-white px-2 py-1 text-[11px] font-semibold text-slate-600 ring-1 ring-slate-200 hover:text-slate-900"
              >
                <RotateCcw className="h-3 w-3" />
                기본값 복원
              </button>
              <button
                type="button"
                onClick={() => setShowSettings(false)}
                className="cursor-pointer rounded-md p-1 text-slate-400 hover:bg-slate-200/60 hover:text-slate-700"
                aria-label="설정 닫기"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <label className="block rounded-lg bg-white p-3 ring-1 ring-slate-200/80">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
                <span>위험 (Red) 기준</span>
                <span className="font-bold text-[#EF4444] tabular-nums">
                  &gt; {thresholds.dangerRate}%
                </span>
              </div>
              <input
                type="range"
                min={105}
                max={140}
                step={1}
                value={thresholds.dangerRate}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  onChangeThresholds({
                    ...thresholds,
                    dangerRate: val,
                    warningRate: Math.min(thresholds.warningRate, val - 1),
                  });
                }}
                className="mt-2 w-full accent-[#EF4444]"
              />
            </label>

            <label className="block rounded-lg bg-white p-3 ring-1 ring-slate-200/80">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
                <span>주의 (Amber) 기준</span>
                <span className="font-bold text-[#F59E0B] tabular-nums">
                  ≥ {thresholds.warningRate}%
                </span>
              </div>
              <input
                type="range"
                min={85}
                max={Math.max(thresholds.dangerRate - 1, 86)}
                step={1}
                value={thresholds.warningRate}
                onChange={(e) =>
                  onChangeThresholds({ ...thresholds, warningRate: Number(e.target.value) })
                }
                className="mt-2 w-full accent-[#F59E0B]"
              />
            </label>

            <label className="block rounded-lg bg-white p-3 ring-1 ring-slate-200/80">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
                <span>불용 예산 (비용) 기준</span>
                <span className="font-bold text-[#1A73E8] tabular-nums">
                  &lt; {thresholds.underutilizedCostRate}%
                </span>
              </div>
              <input
                type="range"
                min={30}
                max={80}
                step={5}
                value={thresholds.underutilizedCostRate}
                onChange={(e) =>
                  onChangeThresholds({
                    ...thresholds,
                    underutilizedCostRate: Number(e.target.value),
                  })
                }
                className="mt-2 w-full accent-[#1A73E8]"
              />
            </label>

            <label className="block rounded-lg bg-white p-3 ring-1 ring-slate-200/80">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
                <span>매출 부진 기준</span>
                <span className="font-bold text-[#1A73E8] tabular-nums">
                  &lt; {thresholds.lowRevenueRate}%
                </span>
              </div>
              <input
                type="range"
                min={65}
                max={95}
                step={5}
                value={thresholds.lowRevenueRate}
                onChange={(e) =>
                  onChangeThresholds({ ...thresholds, lowRevenueRate: Number(e.target.value) })
                }
                className="mt-2 w-full accent-[#1A73E8]"
              />
            </label>
          </div>
        </div>
      )}

      {/* 3종 리스크 카드 그리드 */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {/* 1. 위험 (Red) */}
        {showDanger && (
          <div className="flex flex-col rounded-xl border border-red-200/80 bg-red-50/30 p-4">
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <AlertOctagon className="h-4 w-4 text-[#EF4444]" />
                <h3 className="text-sm font-bold text-slate-900">위험 (예산 초과)</h3>
              </div>
              <span className="rounded-full bg-[#EF4444] px-2 py-0.5 text-[11px] font-bold text-white tabular-nums">
                {dangerRows.length}건 · &gt;{thresholds.dangerRate}%
              </span>
            </div>

            <div className="space-y-2.5">
              {dangerRows.length === 0 ? (
                <p className="rounded-lg bg-white/80 p-3 text-xs text-slate-500">
                  기준({thresholds.dangerRate}%) 초과 위험 항목이 없습니다.
                </p>
              ) : (
                dangerRows.map((item) => (
                  <div
                    key={item.key}
                    className="rounded-lg border border-red-100 bg-white p-3 shadow-2xs"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-xs font-bold text-slate-900">{item.account}</div>
                        <div className="text-[11px] text-slate-500">{item.department}</div>
                      </div>
                      <span className="rounded bg-red-50 px-1.5 py-0.5 text-xs font-bold text-[#EF4444] tabular-nums">
                        {formatPercent(item.executionRate)}
                      </span>
                    </div>
                    <div className="mt-2 grid grid-cols-2 gap-1.5 border-t border-slate-100 pt-2 text-[11px] tabular-nums">
                      <div className="text-slate-500">
                        예산 <span className="font-semibold text-slate-700">{formatCurrency(item.monthBudget, false)}</span>
                      </div>
                      <div className="text-right text-slate-500">
                        실적 <span className="font-bold text-slate-900">{formatCurrency(item.monthActual, false)}</span>
                      </div>
                      <div className="font-semibold text-[#EF4444]">
                        당월 초과 +{formatCurrency(item.monthVariance)}
                      </div>
                      <div className="text-right font-semibold text-red-700">
                        연말 예상 +{formatCurrency(item.projectedYearEndOverrun, false)}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* 2. 주의 (Amber) */}
        {showWarning && (
          <div className="flex flex-col rounded-xl border border-amber-200/80 bg-amber-50/30 p-4">
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-[#F59E0B]" />
                <h3 className="text-sm font-bold text-slate-900">주의 (조기 소진)</h3>
              </div>
              <span className="rounded-full bg-[#F59E0B] px-2 py-0.5 text-[11px] font-bold text-white tabular-nums">
                {warningRows.length}건 · {thresholds.warningRate}~{thresholds.dangerRate}%
              </span>
            </div>

            <div className="space-y-2.5">
              {warningRows.length === 0 ? (
                <p className="rounded-lg bg-white/80 p-3 text-xs text-slate-500">
                  주의 구간에 해당하는 항목이 없습니다.
                </p>
              ) : (
                warningRows.map((item) => (
                  <div
                    key={item.key}
                    className="rounded-lg border border-amber-100 bg-white p-3 shadow-2xs"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-xs font-bold text-slate-900">{item.account}</div>
                        <div className="text-[11px] text-slate-500">{item.department}</div>
                      </div>
                      <span className="rounded bg-amber-50 px-1.5 py-0.5 text-xs font-bold text-[#F59E0B] tabular-nums">
                        {formatPercent(item.executionRate)}
                      </span>
                    </div>
                    <div className="mt-2 flex items-center justify-between border-t border-slate-100 pt-2 text-[11px] tabular-nums">
                      <span className="text-slate-500">
                        예산 {formatCurrency(item.monthBudget, false)} / 실적{' '}
                        <strong className="text-slate-900">{formatCurrency(item.monthActual, false)}</strong>
                      </span>
                    </div>
                    <p className="mt-1.5 rounded bg-amber-50/80 px-2 py-1 text-[11px] font-medium text-amber-800">
                      조기 소진 주의 · 월말 추가 집행 전 사전 승인 권고
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* 3. 불용/부진 경고 (Blue) */}
        {showUnderutilized && (
          <div className="flex flex-col rounded-xl border border-blue-200/80 bg-blue-50/30 p-4">
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Info className="h-4 w-4 text-[#1A73E8]" />
                <h3 className="text-sm font-bold text-slate-900">불용·부진 경고</h3>
              </div>
              <span className="rounded-full bg-[#1A73E8] px-2 py-0.5 text-[11px] font-bold text-white tabular-nums">
                {underutilizedRows.length}건
              </span>
            </div>

            <div className="space-y-2.5">
              {underutilizedRows.length === 0 ? (
                <p className="rounded-lg bg-white/80 p-3 text-xs text-slate-500">
                  불용 우려 비용 또는 부진 매출 항목이 없습니다.
                </p>
              ) : (
                underutilizedRows.map((item) => {
                  const isRevenue = item.category === '매출';
                  return (
                    <div
                      key={item.key}
                      className="rounded-lg border border-blue-100 bg-white p-3 shadow-2xs"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs font-bold text-slate-900">{item.account}</span>
                            <span className="rounded bg-slate-100 px-1 py-0.5 text-[10px] font-semibold text-slate-600">
                              {item.category}
                            </span>
                          </div>
                          <div className="text-[11px] text-slate-500">{item.department}</div>
                        </div>
                        <span className="rounded bg-blue-50 px-1.5 py-0.5 text-xs font-bold text-[#1A73E8] tabular-nums">
                          {formatPercent(item.executionRate)}
                        </span>
                      </div>
                      <div className="mt-2 flex items-center justify-between border-t border-slate-100 pt-2 text-[11px] tabular-nums">
                        <span className="text-slate-500">
                          예산 {formatCurrency(item.monthBudget, false)} / 실적{' '}
                          <strong className="text-slate-900">{formatCurrency(item.monthActual, false)}</strong>
                        </span>
                      </div>
                      <p className="mt-1.5 rounded bg-blue-50/80 px-2 py-1 text-[11px] font-medium text-[#003B7A]">
                        {isRevenue
                          ? '매출 부진 점검 필요 · 파이프라인 및 수주 일정 재확인'
                          : '연말 불용 예산 전용 검토 · 타 필수 계정 재배정 가능'}
                      </p>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
