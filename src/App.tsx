import React, { useEffect, useMemo, useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { Header } from './components/Header';
import { FileUploadBar } from './components/FileUploadBar';
import { KpiCards } from './components/KpiCards';
import { ProfitTrendChart } from './components/ProfitTrendChart';
import { AccountComparisonTable } from './components/AccountComparisonTable';
import { RiskManagementSection } from './components/RiskManagementSection';
import { AiInsightPanel } from './components/AiInsightPanel';
import { generateSampleData } from './data/sampleData';
import { BudgetRecord, RiskLevel, RiskThresholds, AiInsightReport } from './types/finance';
import {
  DEFAULT_RISK_THRESHOLDS,
  buildAccountSummaryRows,
  buildKpiSummary,
  buildMonthlyTrend,
} from './utils/analytics';
import { downloadStandardTemplate, parseBudgetFile } from './utils/excelParser';
import {
  answerFollowUpQuestion,
  formatReportForClipboard,
  generateFinancialInsight,
} from './services/aiAnalysisService';
import { formatYearMonth } from './utils/format';

export const App: React.FC = () => {
  const [records, setRecords] = useState<BudgetRecord[]>(() => generateSampleData(2026));
  const [isSample, setIsSample] = useState(true);
  const [dataSourceLabel, setDataSourceLabel] = useState('기본 기업 손익 샘플 데이터 (1월~11월)');
  const [uploadError, setUploadError] = useState<string | null>(null);

  const [selectedMonth, setSelectedMonth] = useState<number>(11);
  const [selectedDepartment, setSelectedDepartment] = useState<string>('전체');
  const [thresholds, setThresholds] = useState<RiskThresholds>(DEFAULT_RISK_THRESHOLDS);
  const [riskFilter, setRiskFilter] = useState<RiskLevel | 'all'>('all');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((curr) => (curr === msg ? null : curr));
    }, 2800);
  };

  const year = useMemo(() => records[0]?.year ?? 2026, [records]);

  const availableMonths = useMemo(() => {
    const set = new Set(records.map((r) => r.month));
    return Array.from(set).sort((a, b) => a - b);
  }, [records]);

  const departments = useMemo(() => {
    const defaultDepts = ['영업본부', '기술운영본부', '경영지원본부'];
    const dynamic = Array.from(new Set(records.map((r) => r.department)));
    const merged = Array.from(new Set([...defaultDepts, ...dynamic])).filter((d) =>
      dynamic.includes(d)
    );
    return ['전체', ...merged];
  }, [records]);

  // 기준월 보정
  const effectiveMonth = availableMonths.includes(selectedMonth)
    ? selectedMonth
    : availableMonths[availableMonths.length - 1] ?? 1;

  const periodLabel = formatYearMonth(year, effectiveMonth);
  const departmentLabel = selectedDepartment === '전체' ? '전사(전체 본부)' : selectedDepartment;

  const accountRows = useMemo(
    () => buildAccountSummaryRows(records, effectiveMonth, selectedDepartment, thresholds),
    [records, effectiveMonth, selectedDepartment, thresholds]
  );

  const monthlyTrend = useMemo(
    () => buildMonthlyTrend(records, effectiveMonth, selectedDepartment),
    [records, effectiveMonth, selectedDepartment]
  );

  const kpi = useMemo(
    () => buildKpiSummary(records, accountRows, effectiveMonth, selectedDepartment, thresholds),
    [records, accountRows, effectiveMonth, selectedDepartment, thresholds]
  );

  const [aiReport, setAiReport] = useState<AiInsightReport | null>(null);

  useEffect(() => {
    let active = true;
    void generateFinancialInsight({
      periodLabel,
      selectedMonth: effectiveMonth,
      departmentLabel,
      kpi,
      accountRows,
      thresholds,
    }).then((report) => {
      if (active) setAiReport(report);
    });
    return () => {
      active = false;
    };
  }, [periodLabel, effectiveMonth, departmentLabel, kpi, accountRows, thresholds]);

  const handleFileUpload = async (file: File) => {
    setUploadError(null);
    try {
      const result = await parseBudgetFile(file);
      setRecords(result.records);
      setIsSample(false);
      setDataSourceLabel(result.fileName);
      setSelectedDepartment('전체');
      const maxMonth = Math.max(...result.records.map((r) => r.month));
      setSelectedMonth(maxMonth);
      showToast(`'${result.fileName}' (${result.records.length}건) 업로드가 완료되었습니다.`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : '파일 파싱 중 오류가 발생했습니다.';
      setUploadError(msg);
    }
  };

  const handleApplySampleData = () => {
    const sample = generateSampleData(2026);
    setRecords(sample);
    setIsSample(true);
    setDataSourceLabel('기본 기업 손익 샘플 데이터 (1월~11월)');
    setUploadError(null);
    setSelectedMonth(11);
    setSelectedDepartment('전체');
    setRiskFilter('all');
    showToast('1월~11월 표준 기업 손익 샘플 데이터가 적용되었습니다.');
  };

  const handleDownloadTemplate = () => {
    downloadStandardTemplate();
    showToast('표준 엑셀 양식(K-BUDGET_표준양식.xlsx) 다운로드가 시작되었습니다.');
  };

  const handleSelectRiskFilter = (level: RiskLevel | 'all') => {
    setRiskFilter(level);
    const el = document.getElementById('risk-management-section');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleCopyReport = () => {
    if (!aiReport) return;
    const text = formatReportForClipboard(aiReport);
    void navigator.clipboard.writeText(text).then(() => {
      showToast('AI 재무 분석 리포트가 클립보드에 복사되었습니다.');
    });
  };

  const handleAskQuestion = async (question: string) => {
    return answerFollowUpQuestion(question, {
      periodLabel,
      selectedMonth: effectiveMonth,
      departmentLabel,
      kpi,
      accountRows,
      thresholds,
    });
  };

  return (
    <div className="min-h-screen bg-[#F5F7FA] text-slate-900">
      <Header
        year={year}
        availableMonths={availableMonths}
        selectedMonth={effectiveMonth}
        onChangeMonth={setSelectedMonth}
        departments={departments}
        selectedDepartment={selectedDepartment}
        onChangeDepartment={setSelectedDepartment}
        onDownloadTemplate={handleDownloadTemplate}
        onApplySampleData={handleApplySampleData}
      />

      <main className="mx-auto max-w-[1600px] space-y-5 px-4 py-5 sm:px-6">
        {/* 파일 업로드 바 */}
        <FileUploadBar
          dataSourceLabel={dataSourceLabel}
          recordCount={records.length}
          isSample={isSample}
          onFileUpload={handleFileUpload}
          errorMessage={uploadError}
        />

        {/* 핵심 KPI 요약 카드 4종 */}
        <KpiCards kpi={kpi} onSelectRiskFilter={handleSelectRiskFilter} />

        {/* 메인 중앙 65% 좌측 + 35% 우측 고정 AI 패널 */}
        <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(0,65%)_minmax(0,35%)]">
          {/* 좌측 65%: 차트 + 상세 테이블 + 리스크 관리 */}
          <div className="space-y-5">
            <ProfitTrendChart data={monthlyTrend} departmentLabel={departmentLabel} />

            <AccountComparisonTable rows={accountRows} periodLabel={periodLabel} />

            <RiskManagementSection
              rows={accountRows}
              thresholds={thresholds}
              onChangeThresholds={setThresholds}
              activeFilter={riskFilter}
              onChangeFilter={setRiskFilter}
            />
          </div>

          {/* 우측 35%: AI 재무 인사이트 & 조치 권고 */}
          {aiReport && (
            <AiInsightPanel
              report={aiReport}
              onCopyReport={handleCopyReport}
              onAskQuestion={handleAskQuestion}
            />
          )}
        </div>
      </main>

      {/* 토스트 알림 */}
      {toastMessage && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-xl bg-[#003B7A] px-4 py-3 text-xs font-semibold text-white shadow-xl">
          <CheckCircle2 className="h-4 w-4 text-[#10B981]" />
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  );
};

export default App;
