import {
  AccountSummaryRow,
  BudgetRecord,
  KpiSummary,
  MonthlyTrendPoint,
  RiskLevel,
  RiskThresholds,
} from '../types/finance';

export const DEFAULT_RISK_THRESHOLDS: RiskThresholds = {
  dangerRate: 110,
  warningRate: 100,
  underutilizedCostRate: 60,
  lowRevenueRate: 85,
};

export function classifyAccountRisk(
  category: BudgetRecord['category'],
  rate: number,
  thresholds: RiskThresholds
): { level: RiskLevel; reason: string } {
  if (category === '매출') {
    if (rate < thresholds.lowRevenueRate) {
      return {
        level: 'underutilized',
        reason: `매출 달성률 ${thresholds.lowRevenueRate}% 미만 (목표 부진 점검 필요)`,
      };
    }
    return { level: 'normal', reason: '매출 목표 정상 달성 구간' };
  }

  // 비용 (원가 / 판관비)
  if (rate > thresholds.dangerRate) {
    return {
      level: 'danger',
      reason: `예산 집행률 ${thresholds.dangerRate}% 초과 (즉각 비용 통제 필요)`,
    };
  }
  if (rate >= thresholds.warningRate) {
    return {
      level: 'warning',
      reason: `예산 집행률 ${thresholds.warningRate}%~${thresholds.dangerRate}% 구간 (조기 소진 주의)`,
    };
  }
  if (rate < thresholds.underutilizedCostRate) {
    return {
      level: 'underutilized',
      reason: `집행률 ${thresholds.underutilizedCostRate}% 미만 (연말 불용 예산 전용 검토)`,
    };
  }
  return { level: 'normal', reason: '예산 대비 정상 집행 구간' };
}

export function buildAccountSummaryRows(
  records: BudgetRecord[],
  selectedMonth: number,
  selectedDepartment: string,
  thresholds: RiskThresholds
): AccountSummaryRow[] {
  const deptFiltered =
    selectedDepartment === '전체'
      ? records
      : records.filter((r) => r.department === selectedDepartment);

  // 계정+부서+분류별 당월 & 누적(1월~기준월) 집계
  const map = new Map<
    string,
    {
      category: BudgetRecord['category'];
      account: string;
      department: string;
      monthBudget: number;
      monthActual: number;
      ytdBudget: number;
      ytdActual: number;
      ytdMonths: Set<number>;
    }
  >();

  for (const r of deptFiltered) {
    if (r.month > selectedMonth) continue;
    const key = `${r.category}::${r.department}::${r.account}`;
    let entry = map.get(key);
    if (!entry) {
      entry = {
        category: r.category,
        account: r.account,
        department: r.department,
        monthBudget: 0,
        monthActual: 0,
        ytdBudget: 0,
        ytdActual: 0,
        ytdMonths: new Set(),
      };
      map.set(key, entry);
    }
    entry.ytdBudget += r.budget;
    entry.ytdActual += r.actual;
    entry.ytdMonths.add(r.month);
    if (r.month === selectedMonth) {
      entry.monthBudget += r.budget;
      entry.monthActual += r.actual;
    }
  }

  const remainingMonths = Math.max(12 - selectedMonth, 1);

  const rows: AccountSummaryRow[] = [];
  for (const [key, item] of map.entries()) {
    const monthVariance = item.monthActual - item.monthBudget;
    const executionRate = item.monthBudget > 0 ? (item.monthActual / item.monthBudget) * 100 : 0;
    const ytdRate = item.ytdBudget > 0 ? (item.ytdActual / item.ytdBudget) * 100 : 0;
    const { level, reason } = classifyAccountRisk(item.category, executionRate, thresholds);

    // 예상 연말 초과액: (누적 초과액) + (당월 초과 추세 * 잔여개월)
    const ytdOverrun = item.category === '매출' ? 0 : Math.max(0, item.ytdActual - item.ytdBudget);
    const monthOverrun = item.category === '매출' ? 0 : Math.max(0, monthVariance);
    const projectedYearEndOverrun = Math.round(ytdOverrun + monthOverrun * remainingMonths);

    // 영업이익 영향액: 매출은 actual - budget, 비용은 budget - actual
    const operatingProfitImpact =
      item.category === '매출' ? monthVariance : -monthVariance;

    rows.push({
      key,
      category: item.category,
      account: item.account,
      department: item.department,
      monthBudget: item.monthBudget,
      monthActual: item.monthActual,
      monthVariance,
      executionRate,
      ytdBudget: item.ytdBudget,
      ytdActual: item.ytdActual,
      ytdRate,
      riskLevel: level,
      riskReason: reason,
      projectedYearEndOverrun,
      operatingProfitImpact,
    });
  }

  const categoryOrder: Record<BudgetRecord['category'], number> = {
    매출: 0,
    원가: 1,
    판관비: 2,
  };

  return rows.sort((a, b) => {
    if (categoryOrder[a.category] !== categoryOrder[b.category]) {
      return categoryOrder[a.category] - categoryOrder[b.category];
    }
    return b.executionRate - a.executionRate;
  });
}

export function buildMonthlyTrend(
  records: BudgetRecord[],
  selectedMonth: number,
  selectedDepartment: string
): MonthlyTrendPoint[] {
  const deptFiltered =
    selectedDepartment === '전체'
      ? records
      : records.filter((r) => r.department === selectedDepartment);

  const monthSet = new Set<number>();
  for (const r of deptFiltered) {
    if (r.month <= selectedMonth) monthSet.add(r.month);
  }
  const months = Array.from(monthSet).sort((a, b) => a - b);

  return months.map((m) => {
    const monthRecs = deptFiltered.filter((r) => r.month === m);
    let revB = 0;
    let revA = 0;
    let costB = 0;
    let costA = 0;

    for (const r of monthRecs) {
      if (r.category === '매출') {
        revB += r.budget;
        revA += r.actual;
      } else {
        costB += r.budget;
        costA += r.actual;
      }
    }

    const opB = revB - costB;
    const opA = revA - costA;

    return {
      month: m,
      label: `${m}월`,
      revenueBudget: Math.round(revB),
      revenueActual: Math.round(revA),
      revenueRate: revB > 0 ? Number(((revA / revB) * 100).toFixed(1)) : 0,
      costBudget: Math.round(costB),
      costActual: Math.round(costA),
      costRate: costB > 0 ? Number(((costA / costB) * 100).toFixed(1)) : 0,
      opBudget: Math.round(opB),
      opActual: Math.round(opA),
      opRate: opB !== 0 ? Number(((opA / opB) * 100).toFixed(1)) : 0,
    };
  });
}

export function buildKpiSummary(
  records: BudgetRecord[],
  accountRows: AccountSummaryRow[],
  selectedMonth: number,
  selectedDepartment: string,
  thresholds: RiskThresholds
): KpiSummary {
  const ytdRecords = records.filter(
    (r) =>
      r.month <= selectedMonth &&
      (selectedDepartment === '전체' || r.department === selectedDepartment)
  );

  let totalRevenueBudget = 0;
  let totalRevenueActual = 0;
  let totalCostBudget = 0;
  let totalCostActual = 0;

  for (const r of ytdRecords) {
    if (r.category === '매출') {
      totalRevenueBudget += r.budget;
      totalRevenueActual += r.actual;
    } else {
      totalCostBudget += r.budget;
      totalCostActual += r.actual;
    }
  }

  const totalCostRate = totalCostBudget > 0 ? (totalCostActual / totalCostBudget) * 100 : 0;
  const remainingCostBudget = totalCostBudget - totalCostActual;
  const costStatus: KpiSummary['costStatus'] =
    totalCostRate > thresholds.dangerRate
      ? '초과'
      : totalCostRate >= thresholds.warningRate
      ? '주의'
      : '정상';

  const totalRevenueRate =
    totalRevenueBudget > 0 ? (totalRevenueActual / totalRevenueBudget) * 100 : 0;
  const revenueVariance = totalRevenueActual - totalRevenueBudget;

  const totalOpBudget = totalRevenueBudget - totalCostBudget;
  const totalOpActual = totalRevenueActual - totalCostActual;
  const totalOpRate = totalOpBudget !== 0 ? (totalOpActual / totalOpBudget) * 100 : 0;
  const opMargin = totalRevenueActual > 0 ? (totalOpActual / totalRevenueActual) * 100 : 0;
  const opVariance = totalOpActual - totalOpBudget;

  const dangerCount = accountRows.filter((r) => r.riskLevel === 'danger').length;
  const warningCount = accountRows.filter((r) => r.riskLevel === 'warning').length;
  const underutilizedCount = accountRows.filter((r) => r.riskLevel === 'underutilized').length;

  return {
    totalCostBudget: Math.round(totalCostBudget),
    totalCostActual: Math.round(totalCostActual),
    totalCostRate,
    remainingCostBudget: Math.round(remainingCostBudget),
    costStatus,
    totalRevenueBudget: Math.round(totalRevenueBudget),
    totalRevenueActual: Math.round(totalRevenueActual),
    totalRevenueRate,
    revenueVariance: Math.round(revenueVariance),
    totalOpBudget: Math.round(totalOpBudget),
    totalOpActual: Math.round(totalOpActual),
    totalOpRate,
    opMargin,
    opVariance: Math.round(opVariance),
    dangerCount,
    warningCount,
    underutilizedCount,
  };
}
