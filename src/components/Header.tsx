import React from 'react';
import { Building2, Calendar, Download, RotateCcw, BarChart3 } from 'lucide-react';
import { formatYearMonth } from '../utils/format';

interface HeaderProps {
  year: number;
  availableMonths: number[];
  selectedMonth: number;
  onChangeMonth: (month: number) => void;
  departments: string[];
  selectedDepartment: string;
  onChangeDepartment: (dept: string) => void;
  onDownloadTemplate: () => void;
  onApplySampleData: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  year,
  availableMonths,
  selectedMonth,
  onChangeMonth,
  departments,
  selectedDepartment,
  onChangeDepartment,
  onDownloadTemplate,
  onApplySampleData,
}) => {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/90 bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        {/* 좌측 로고 및 타이틀 */}
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#003B7A] text-white shadow-sm">
            <BarChart3 className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="rounded bg-[#003B7A]/10 px-1.5 py-0.5 text-[11px] font-bold tracking-wider text-[#003B7A]">
                K-BUDGET
              </span>
              <span className="text-[11px] font-medium text-slate-400">
                Enterprise P&amp;L &amp; Risk Intelligence
              </span>
            </div>
            <h1 className="text-base font-bold tracking-tight text-slate-900 sm:text-lg">
              전사 예산 및 손익 분석 시스템
            </h1>
          </div>
        </div>

        {/* 우측 필터 및 액션 버튼 */}
        <div className="flex flex-wrap items-center gap-2">
          {/* 기준년월 선택 */}
          <div className="relative flex items-center">
            <Calendar className="pointer-events-none absolute left-2.5 h-4 w-4 text-slate-400" />
            <select
              aria-label="기준년월 선택"
              value={selectedMonth}
              onChange={(e) => onChangeMonth(Number(e.target.value))}
              className="h-9 cursor-pointer rounded-lg border border-slate-200 bg-slate-50 pl-8 pr-7 text-sm font-semibold text-slate-700 transition hover:border-slate-300 focus:border-[#1A73E8] focus:bg-white focus:outline-none"
            >
              {availableMonths.map((m) => (
                <option key={m} value={m}>
                  {formatYearMonth(year, m)}
                </option>
              ))}
            </select>
          </div>

          {/* 부서 필터 */}
          <div className="relative flex items-center">
            <Building2 className="pointer-events-none absolute left-2.5 h-4 w-4 text-slate-400" />
            <select
              aria-label="부서 필터"
              value={selectedDepartment}
              onChange={(e) => onChangeDepartment(e.target.value)}
              className="h-9 cursor-pointer rounded-lg border border-slate-200 bg-slate-50 pl-8 pr-7 text-sm font-semibold text-slate-700 transition hover:border-slate-300 focus:border-[#1A73E8] focus:bg-white focus:outline-none"
            >
              {departments.map((dept) => (
                <option key={dept} value={dept}>
                  {dept === '전체' ? '전체 본부' : dept}
                </option>
              ))}
            </select>
          </div>

          <div className="hidden h-5 w-px bg-slate-200 sm:block" />

          {/* 표준 엑셀 양식 다운로드 */}
          <button
            type="button"
            onClick={onDownloadTemplate}
            className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 transition hover:border-[#003B7A]/40 hover:bg-slate-50 hover:text-[#003B7A]"
          >
            <Download className="h-3.5 w-3.5" />
            <span>표준 엑셀 양식 다운로드</span>
          </button>

          {/* 샘플 데이터 즉시 적용 */}
          <button
            type="button"
            onClick={onApplySampleData}
            className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg bg-[#003B7A] px-3 text-xs font-semibold text-white shadow-xs transition hover:bg-[#0A4D96]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>샘플 데이터 즉시 적용</span>
          </button>
        </div>
      </div>
    </header>
  );
};
