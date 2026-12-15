import {
  AccountSummaryRow,
  ActionItem,
  AiInsightReport,
  KpiSummary,
  RiskThresholds,
  VarianceCause,
} from '../types/finance';
import { formatCurrency, formatNumber, formatPercent, formatSignedCurrency } from '../utils/format';

export interface AiAnalysisContext {
  periodLabel: string;
  selectedMonth: number;
  departmentLabel: string;
  kpi: KpiSummary;
  accountRows: AccountSummaryRow[];
  thresholds: RiskThresholds;
  geminiApiKey?: string;
}

/**
 * 규칙 기반 정밀 AI 재무 인사이트 엔진 (API 키 없이 즉시 실행)
 */
function buildRuleBasedInsight(ctx: AiAnalysisContext): AiInsightReport {
  const { periodLabel, departmentLabel, kpi, accountRows, thresholds, selectedMonth } = ctx;

  // 1. 영업이익 증감에 가장 큰 영향을 준 상위 3개 계정 (절댓값 기준 정렬)
  const sortedByImpact = [...accountRows].sort(
    (a, b) => Math.abs(b.operatingProfitImpact) - Math.abs(a.operatingProfitImpact)
  );

  const varianceCauses: VarianceCause[] = sortedByImpact.slice(0, 3).map((row) => {
    const isFavorable = row.operatingProfitImpact >= 0;
    const verb =
      row.category === '매출'
        ? row.monthVariance >= 0
          ? '목표 초과 달성'
          : '목표 대비 부진'
        : row.monthVariance > 0
        ? '예산 초과 집행'
        : '예산 절감 집행';

    return {
      account: row.account,
      department: row.department,
      category: row.category,
      budget: row.monthBudget,
      actual: row.monthActual,
      variance: row.monthVariance,
      opImpact: row.operatingProfitImpact,
      rate: row.executionRate,
      summary: `${row.department} ${row.account}(${row.category})이 ${verb}(집행률 ${formatPercent(
        row.executionRate
      )})하며 당월 영업이익에 ${formatSignedCurrency(row.operatingProfitImpact)} ${
        isFavorable ? '개선' : '감소'
      } 영향을 미쳤습니다.`,
    };
  });

  // 2. 위험 항목 집중 진단
  const dangerItems = accountRows.filter((r) => r.riskLevel === 'danger');
  const warningItems = accountRows.filter((r) => r.riskLevel === 'warning');
  const underutilizedCosts = accountRows.filter(
    (r) => r.riskLevel === 'underutilized' && r.category !== '매출'
  );
  const lowRevenues = accountRows.filter(
    (r) => r.riskLevel === 'underutilized' && r.category === '매출'
  );

  const estimatedYearEndOverrunTotal = dangerItems.reduce(
    (acc, item) => acc + item.projectedYearEndOverrun,
    0
  );
  const remainingMonths = Math.max(12 - selectedMonth, 1);
  const monthlyOpGap = accountRows.reduce((acc, r) => acc + r.operatingProfitImpact, 0);
  const estimatedYearEndOpImpact = Math.round(kpi.opVariance + monthlyOpGap * remainingMonths);

  const details: string[] = [];
  if (dangerItems.length > 0) {
    const topDanger = dangerItems[0];
    details.push(
      `위험(>${thresholds.dangerRate}%) ${dangerItems.length}건 중 '${topDanger.account}'(${
        topDanger.department
      })가 집행률 ${formatPercent(topDanger.executionRate)}로 가장 높으며, 당월 ${formatSignedCurrency(
        topDanger.monthVariance
      )} 초과했습니다.`
    );
    details.push(
      `현재 추세 지속 시 위험 계정군의 연말 누적 예산 초과액은 약 ${formatCurrency(
        estimatedYearEndOverrunTotal
      )}으로 추정됩니다.`
    );
  } else {
    details.push(`현재 기준(${thresholds.dangerRate}%)을 초과하는 위험 등급 비용 계정은 감지되지 않았습니다.`);
  }

  if (warningItems.length > 0) {
    details.push(
      `주의(${thresholds.warningRate}%~${thresholds.dangerRate}%) 등급 ${warningItems
        .map((w) => w.account)
        .join(', ')} 항목은 잔여 기간 조기 소진 가능성이 높아 사전 통제가 필요합니다.`
    );
  }

  if (lowRevenues.length > 0) {
    const lr = lowRevenues[0];
    details.push(
      `매출 부문 '${lr.account}' 달성률이 ${formatPercent(lr.executionRate)}로 기준(${
        thresholds.lowRevenueRate
      }%)을 하회하여 손익 방어력을 약화시키고 있습니다.`
    );
  }

  const headline =
    dangerItems.length > 0
      ? `위험 ${dangerItems.length}건·주의 ${warningItems.length}건 감지 — 연말 추정 영업이익 편차 ${formatSignedCurrency(
          estimatedYearEndOpImpact
        )}`
      : `전반적 예산 통제 양호 — 연말 추정 영업이익 편차 ${formatSignedCurrency(
          estimatedYearEndOpImpact
        )}`;

  // 3. 권고 조치 사항 (Action Items)
  const actionItems: ActionItem[] = [];

  if (dangerItems.length > 0) {
    const topNames = dangerItems
      .slice(0, 2)
      .map((d) => `${d.account}(${formatPercent(d.executionRate)})`)
      .join(', ');
    actionItems.push({
      id: 'act-cost-control',
      priority: '긴급',
      category: '비용 통제',
      title: `${dangerItems[0].department} 초과 계정 집행 승인 강화`,
      description: `${topNames} 항목에 대해 잔여 기간 사전 품의제(CFO 승인)를 적용하고 비필수 집행을 즉시 동결하세요.`,
    });
  }

  if (underutilizedCosts.length > 0) {
    const totalUnused = underutilizedCosts.reduce(
      (sum, item) => sum + Math.max(0, item.ytdBudget - item.ytdActual),
      0
    );
    actionItems.push({
      id: 'act-reallocation',
      priority: '중요',
      category: '불용 예산 전용',
      title: `저집행 계정 잔여 예산 ${formatCurrency(totalUnused)} 전략적 재배정 검토`,
      description: `${underutilizedCosts
        .map((u) => `${u.account}(${formatPercent(u.executionRate)})`)
        .join(', ')}의 누적 미집행 재원을 필수 운영비 또는 긴급 초과 계정 보전용으로 예산 전용(이체) 검토하세요.`,
    });
  }

  if (lowRevenues.length > 0) {
    const lr = lowRevenues[0];
    actionItems.push({
      id: 'act-revenue-defense',
      priority: '중요',
      category: '수익성 방어',
      title: `'${lr.account}' 파이프라인 점검 및 매출 만회 플랜 가동`,
      description: `${lr.department} 주관으로 미수주 파이프라인의 연내 조기 클로징 및 주력 제품군 교차판매 프로모션을 실행해 목표 대비 부족분(${formatCurrency(
        Math.abs(lr.monthVariance)
      )})을 만회하세요.`,
    });
  }

  actionItems.push({
    id: 'act-forecast-review',
    priority: '권고',
    category: '월간 결산 거버넌스',
    title: '본부별 연말 추정(Rolling Forecast) 주간 모니터링 전환',
    description: `현재 누적 영업이익률 ${formatPercent(kpi.opMargin)} 방어를 위해 월말 마감 전 주간 단위로 예산 대비 실적 편차 리포트를 경영진과 공유하세요.`,
  });

  const opStatusText =
    kpi.opVariance >= 0
      ? `목표 대비 ${formatSignedCurrency(kpi.opVariance)} 상회`
      : `목표 대비 ${formatSignedCurrency(kpi.opVariance)} 하회`;

  const executiveSummary = `${periodLabel} 기준 ${departmentLabel} 누적 매출은 ${formatCurrency(
    kpi.totalRevenueActual
  )}(달성률 ${formatPercent(kpi.totalRevenueRate)}), 누적 영업이익은 ${formatCurrency(
    kpi.totalOpActual
  )}(이익률 ${formatPercent(kpi.opMargin)}, ${opStatusText})입니다. 비용 집행률은 ${formatPercent(
    kpi.totalCostRate
  )}로 ${dangerItems.length > 0 ? '일부 초과 계정에 대한 선제적 통제가 요구됩니다.' : '안정적 범위에서 관리되고 있습니다.'}`;

  return {
    generatedAt: new Date().toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' }),
    mode: 'rule-engine',
    periodLabel,
    departmentLabel,
    executiveSummary,
    varianceCauses,
    riskDiagnosis: {
      headline,
      details,
      estimatedYearEndOpImpact,
      estimatedYearEndOverrunTotal,
    },
    actionItems,
  };
}

/**
 * Gemini API 연동 진입점 (향후 API 키 제공 시 실제 LLM 호출, 미제공 시 규칙형 AI 즉시 반환)
 */
export async function generateFinancialInsight(
  ctx: AiAnalysisContext
): Promise<AiInsightReport> {
  const apiKey = ctx.geminiApiKey || (import.meta.env.VITE_GEMINI_API_KEY as string | undefined);

  if (!apiKey) {
    return buildRuleBasedInsight(ctx);
  }

  try {
    const prompt = `당신은 엔터프라이즈 CFO 보좌 재무 분석 AI입니다. 다음 ${ctx.periodLabel} ${ctx.departmentLabel} 손익 데이터를 분석해 한국어로 핵심 요약을 작성하세요.\n` +
      `누적 매출: ${ctx.kpi.totalRevenueActual}백만원(목표 ${ctx.kpi.totalRevenueBudget}), 누적 비용: ${ctx.kpi.totalCostActual}백만원(예산 ${ctx.kpi.totalCostBudget}), 누적 영업이익: ${ctx.kpi.totalOpActual}백만원(목표 ${ctx.kpi.totalOpBudget}).`;

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(
        apiKey
      )}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
        }),
      }
    );

    if (!response.ok) {
      return buildRuleBasedInsight(ctx);
    }

    const data = await response.json();
    const llmText: string | undefined = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    const baseReport = buildRuleBasedInsight(ctx);

    return {
      ...baseReport,
      mode: 'gemini-api',
      executiveSummary: llmText?.trim() || baseReport.executiveSummary,
    };
  } catch {
    return buildRuleBasedInsight(ctx);
  }
}

/**
 * AI 리포트 텍스트 복사 포맷 생성
 */
export function formatReportForClipboard(report: AiInsightReport): string {
  const lines: string[] = [
    `[K-BUDGET AI 재무 인사이트 브리핑]`,
    `기준: ${report.periodLabel} | 대상: ${report.departmentLabel} | 생성시각: ${report.generatedAt}`,
    ``,
    `■ 핵심 요약`,
    report.executiveSummary,
    ``,
    `■ 1. 예산 대비 차이 원인 분석 (영업이익 영향 상위 3개 계정)`,
    ...report.varianceCauses.map(
      (c, i) =>
        `${i + 1}) ${c.account} (${c.department}/${c.category}): 예산 ${formatNumber(
          c.budget
        )} vs 실적 ${formatNumber(c.actual)} 백만원 (집행률 ${formatPercent(
          c.rate
        )}, 영업이익 영향 ${formatSignedCurrency(c.opImpact)})`
    ),
    ``,
    `■ 2. 위험 항목 집중 진단`,
    `- ${report.riskDiagnosis.headline}`,
    ...report.riskDiagnosis.details.map((d) => `- ${d}`),
    ``,
    `■ 3. 권고 조치 사항 (Action Items)`,
    ...report.actionItems.map((a, i) => `${i + 1}) [${a.priority}/${a.category}] ${a.title} - ${a.description}`),
  ];

  return lines.join('\n');
}

/**
 * 미니 입력창 추가 질문 응답 생성 (현재 필터링된 데이터 기반 즉시 분석)
 */
export async function answerFollowUpQuestion(
  question: string,
  ctx: AiAnalysisContext
): Promise<string> {
  const q = question.trim();
  const normalized = q.toLowerCase().replace(/\s+/g, '');
  const { accountRows, kpi, periodLabel, departmentLabel } = ctx;

  // 1. 특정 계정과목 언급 매칭 (부분 문자열 매칭: 예 "마케팅" -> "마케팅·광고선전비")
  const matchedAccounts = accountRows.filter((row) => {
    const accNorm = row.account.toLowerCase().replace(/[·()\s]/g, '');
    const tokens = row.account
      .toLowerCase()
      .split(/[·\s()]+/)
      .filter((t) => t.length >= 2);
    return (
      normalized.includes(accNorm) ||
      tokens.some((t) => normalized.includes(t.replace(/비$|매출$/, '')) && t.replace(/비$|매출$/, '').length >= 2)
    );
  });

  if (matchedAccounts.length > 0) {
    const row = matchedAccounts[0];
    const impactDirection = row.operatingProfitImpact >= 0 ? '증가(유리)' : '감소(불리)';
    const opRatio =
      kpi.totalOpBudget !== 0
        ? Math.abs((row.operatingProfitImpact / kpi.totalOpBudget) * 100)
        : 0;

    return `[${row.account} 집중 분석 — ${periodLabel}]\n• 소속/분류: ${row.department} / ${
      row.category
    }\n• 당월 예산 대비 실적: 예산 ${formatCurrency(row.monthBudget)} vs 실적 ${formatCurrency(
      row.monthActual
    )} (집행률 ${formatPercent(row.executionRate)}, 차이 ${formatSignedCurrency(
      row.monthVariance
    )})\n• 영업이익 영향: 당월 영업이익에 ${formatSignedCurrency(
      row.operatingProfitImpact
    )} ${impactDirection} 영향을 미쳤으며, 이는 누적 목표 영업이익 대비 약 ${formatPercent(
      opRatio
    )} 비중입니다.\n• 누적 기준: 예산 ${formatCurrency(row.ytdBudget)} / 실적 ${formatCurrency(
      row.ytdActual
    )} (${formatPercent(row.ytdRate)})${
      row.projectedYearEndOverrun > 0
        ? `\n• 연말 추정 초과액: 약 ${formatCurrency(row.projectedYearEndOverrun)} — 사전 통제 권고`
        : ''
    }`;
  }

  // 2. 불용 예산 / 저집행 질문
  if (normalized.includes('불용') || normalized.includes('남은') || normalized.includes('전용')) {
    const unused = accountRows.filter(
      (r) => r.riskLevel === 'underutilized' && r.category !== '매출'
    );
    if (unused.length === 0) {
      return `${periodLabel} ${departmentLabel} 기준 불용 우려(집행률 ${ctx.thresholds.underutilizedCostRate}% 미만) 비용 계정은 없습니다. 현재 전체 비용 잔여 예산은 ${formatCurrency(
        kpi.remainingCostBudget
      )}입니다.`;
    }
    const totalUnusedYtd = unused.reduce((s, r) => s + Math.max(0, r.ytdBudget - r.ytdActual), 0);
    return `[불용 우려 예산 요약 — ${periodLabel}]\n총 ${unused.length}개 계정에서 누적 ${formatCurrency(
      totalUnusedYtd
    )} 규모의 미집행 재원이 확인됩니다.\n${unused
      .map(
        (u) =>
          `• ${u.account}(${u.department}): 당월 집행률 ${formatPercent(
            u.executionRate
          )}, 누적 잔여 ${formatCurrency(Math.max(0, u.ytdBudget - u.ytdActual))}`
      )
      .join('\n')}\n→ 초과 위험 계정 보전용으로 예산 전용을 검토하시기 바랍니다.`;
  }

  // 3. 위험 / 초과 질문
  if (normalized.includes('위험') || normalized.includes('초과') || normalized.includes('리스크')) {
    const dangers = accountRows.filter((r) => r.riskLevel === 'danger');
    if (dangers.length === 0) {
      return `${periodLabel} ${departmentLabel} 기준 위험(${ctx.thresholds.dangerRate}% 초과) 등급 계정은 없습니다.`;
    }
    return `[위험 등급 계정 요약 — ${periodLabel}]\n총 ${dangers.length}건이 기준(${
      ctx.thresholds.dangerRate
    }%)을 초과했습니다.\n${dangers
      .map(
        (d) =>
          `• ${d.account}(${d.department}): 집행률 ${formatPercent(
            d.executionRate
          )}, 당월 초과 ${formatSignedCurrency(d.monthVariance)}, 연말 예상 초과 ${formatCurrency(
            d.projectedYearEndOverrun
          )}`
      )
      .join('\n')}`;
  }

  // 4. 영업이익 / 매출 / 요약 질문
  if (normalized.includes('영업이익') || normalized.includes('매출') || normalized.includes('요약')) {
    const topCause = [...accountRows].sort(
      (a, b) => Math.abs(b.operatingProfitImpact) - Math.abs(a.operatingProfitImpact)
    )[0];
    return `[${periodLabel} ${departmentLabel} 손익 핵심 요약]\n• 누적 매출: ${formatCurrency(
      kpi.totalRevenueActual
    )} (목표 대비 ${formatPercent(kpi.totalRevenueRate)}, ${formatSignedCurrency(
      kpi.revenueVariance
    )})\n• 누적 비용: ${formatCurrency(kpi.totalCostActual)} (집행률 ${formatPercent(
      kpi.totalCostRate
    )})\n• 누적 영업이익: ${formatCurrency(kpi.totalOpActual)} (이익률 ${formatPercent(
      kpi.opMargin
    )}, 목표 대비 ${formatSignedCurrency(kpi.opVariance)})\n• 최대 변동 요인: ${
      topCause
        ? `${topCause.account}(${formatSignedCurrency(topCause.operatingProfitImpact)})`
        : '해당 없음'
    }`;
  }

  // 5. 기본 안내 + 핵심 수치 응답
  return `'${q}'에 대한 ${periodLabel} ${departmentLabel} 기준 분석 결과입니다.\n현재 누적 영업이익은 ${formatCurrency(
    kpi.totalOpActual
  )}(목표 대비 ${formatSignedCurrency(kpi.opVariance)}), 위험 등급은 ${
    kpi.dangerCount
  }건, 주의 등급은 ${kpi.warningCount}건입니다.\n구체적인 계정명(예: "마케팅비", "외주가공비", "신규사업매출")이나 "불용 예산", "위험 항목" 등을 포함해 질문하시면 상세 수치로 분석해 드립니다.`;
}
