export type Category = '매출' | '원가' | '판관비';

export type Department = '영업본부' | '기술운영본부' | '경영지원본부' | string;

export interface BudgetRecord {
  id: string;
  month: number; // 1 ~ 12
  year: number; // e.g., 2026
  department: Department;
  category: Category;
  account: string;
  budget: number; // 단위: 백만원
  actual: number; // 단위: 백만원
}

export type RiskLevel = 'danger' | 'warning' | 'underutilized' | 'normal';

export interface RiskThresholds {
  dangerRate: number; // 기본 110 (%) - 비용 초과 위험
  warningRate: number; // 기본 100 (%) - 비용 주의
  underutilizedCostRate: number; // 기본 60 (%) - 불용 우려 비용
  lowRevenueRate: number; // 기본 85 (%) - 매출 부진 경고
}

export interface AccountSummaryRow {
  key: string;
  category: Category;
  account: string;
  department: string;
  monthBudget: number;
  monthActual: number;
  monthVariance: number; // actual - budget
  executionRate: number; // (actual / budget) * 100
  ytdBudget: number;
  ytdActual: number;
  ytdRate: number;
  riskLevel: RiskLevel;
  riskReason: string;
  projectedYearEndOverrun: number; // 예상 연말 초과액 (비용 기준)
  operatingProfitImpact: number; // 영업이익 영향액 (+ 유리, - 불리)
}

export interface MonthlyTrendPoint {
  month: number;
  label: string; // e.g., "1월"
  revenueBudget: number;
  revenueActual: number;
  revenueRate: number;
  costBudget: number; // 원가 + 판관비
  costActual: number;
  costRate: number;
  opBudget: number; // 영업이익 예산
  opActual: number; // 영업이익 실적
  opRate: number; // 영업이익 달성률
}

export interface KpiSummary {
  // 1. 총 비용 예산 집행 현황 (누적)
  totalCostBudget: number;
  totalCostActual: number;
  totalCostRate: number;
  remainingCostBudget: number;
  costStatus: '정상' | '주의' | '초과';

  // 2. 누적 매출액 달성 현황
  totalRevenueBudget: number;
  totalRevenueActual: number;
  totalRevenueRate: number;
  revenueVariance: number;

  // 3. 영업이익 달성 현황
  totalOpBudget: number;
  totalOpActual: number;
  totalOpRate: number;
  opMargin: number; // 영업이익률 (%)
  opVariance: number;

  // 4. 리스크 감지 요약 (기준월 계정 기준)
  dangerCount: number;
  warningCount: number;
  underutilizedCount: number;
}

export interface VarianceCause {
  account: string;
  department: string;
  category: Category;
  budget: number;
  actual: number;
  variance: number;
  opImpact: number;
  rate: number;
  summary: string;
}

export interface RiskDiagnosis {
  headline: string;
  details: string[];
  estimatedYearEndOpImpact: number;
  estimatedYearEndOverrunTotal: number;
}

export interface ActionItem {
  id: string;
  priority: '긴급' | '중요' | '권고';
  category: string;
  title: string;
  description: string;
}

export interface AiInsightReport {
  generatedAt: string;
  mode: 'rule-engine' | 'gemini-api';
  periodLabel: string;
  departmentLabel: string;
  executiveSummary: string;
  varianceCauses: VarianceCause[];
  riskDiagnosis: RiskDiagnosis;
  actionItems: ActionItem[];
}

export interface AiChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}
