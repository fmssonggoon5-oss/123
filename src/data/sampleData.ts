import { BudgetRecord, Category, Department } from '../types/finance';

interface AccountTemplate {
  department: Department;
  category: Category;
  account: string;
  baseBudget: number; // 월 기본 예산 (백만원)
  growthPerMonth: number; // 월별 계절성/성장 추세
  // 월별(1~11월) 실적 대비 예산 비율
  monthlyRatios: number[];
}

const ACCOUNT_TEMPLATES: AccountTemplate[] = [
  // 매출 (Revenue)
  {
    department: '영업본부',
    category: '매출',
    account: '제품매출',
    baseBudget: 1850,
    growthPerMonth: 28,
    monthlyRatios: [0.98, 0.99, 1.02, 1.01, 1.03, 1.04, 1.0, 1.02, 1.05, 1.03, 1.04],
  },
  {
    department: '영업본부',
    category: '매출',
    account: '용역·구독매출',
    baseBudget: 920,
    growthPerMonth: 22,
    monthlyRatios: [1.01, 1.02, 1.04, 1.05, 1.03, 1.06, 1.04, 1.05, 1.07, 1.06, 1.08],
  },
  {
    department: '기술운영본부',
    category: '매출',
    account: '신규사업매출',
    baseBudget: 480,
    growthPerMonth: 15,
    monthlyRatios: [0.92, 0.89, 0.91, 0.87, 0.86, 0.88, 0.84, 0.82, 0.83, 0.79, 0.76],
  },

  // 원가 (COGS)
  {
    department: '기술운영본부',
    category: '원가',
    account: '원재료비',
    baseBudget: 860,
    growthPerMonth: 12,
    monthlyRatios: [0.97, 0.98, 1.0, 1.01, 0.99, 1.02, 1.01, 1.03, 1.04, 1.05, 1.06],
  },
  {
    department: '기술운영본부',
    category: '원가',
    account: '외주가공비',
    baseBudget: 410,
    growthPerMonth: 8,
    monthlyRatios: [0.96, 0.99, 1.02, 1.04, 1.05, 1.08, 1.09, 1.11, 1.13, 1.15, 1.19],
  },
  {
    department: '기술운영본부',
    category: '원가',
    account: '인프라·클라우드 운영비',
    baseBudget: 290,
    growthPerMonth: 6,
    monthlyRatios: [0.98, 1.0, 1.03, 1.05, 1.06, 1.08, 1.1, 1.11, 1.12, 1.14, 1.16],
  },

  // 판관비 (SG&A)
  {
    department: '경영지원본부',
    category: '판관비',
    account: '급여 및 복리후생',
    baseBudget: 540,
    growthPerMonth: 4,
    monthlyRatios: [0.99, 0.99, 1.0, 0.98, 0.99, 1.01, 1.0, 0.99, 1.0, 0.99, 0.99],
  },
  {
    department: '영업본부',
    category: '판관비',
    account: '마케팅·광고선전비',
    baseBudget: 260,
    growthPerMonth: 5,
    monthlyRatios: [0.94, 0.96, 1.02, 1.05, 1.08, 1.12, 1.07, 1.11, 1.15, 1.19, 1.24],
  },
  {
    department: '영업본부',
    category: '판관비',
    account: '여비교통비',
    baseBudget: 95,
    growthPerMonth: 2,
    monthlyRatios: [0.91, 0.94, 0.98, 1.0, 1.01, 1.02, 0.99, 1.01, 1.03, 1.04, 1.05],
  },
  {
    department: '경영지원본부',
    category: '판관비',
    account: '지급수수료',
    baseBudget: 135,
    growthPerMonth: 2,
    monthlyRatios: [0.95, 0.97, 0.96, 0.98, 0.94, 0.97, 0.96, 0.95, 0.98, 0.96, 0.95],
  },
  {
    department: '경영지원본부',
    category: '판관비',
    account: '교육훈련비',
    baseBudget: 85,
    growthPerMonth: 1,
    monthlyRatios: [0.58, 0.52, 0.61, 0.55, 0.49, 0.54, 0.48, 0.46, 0.51, 0.49, 0.47],
  },
  {
    department: '기술운영본부',
    category: '판관비',
    account: '연구개발비(R&D)',
    baseBudget: 180,
    growthPerMonth: 3,
    monthlyRatios: [0.68, 0.65, 0.62, 0.6, 0.59, 0.57, 0.56, 0.58, 0.55, 0.54, 0.53],
  },
];

export function generateSampleData(year = 2026): BudgetRecord[] {
  const records: BudgetRecord[] = [];
  let seq = 1;

  for (let month = 1; month <= 11; month++) {
    for (const tpl of ACCOUNT_TEMPLATES) {
      const seasonalFactor = month === 6 || month === 11 ? 1.04 : month === 2 ? 0.95 : 1.0;
      const budget = Math.round((tpl.baseBudget + tpl.growthPerMonth * (month - 1)) * seasonalFactor);
      const ratio = tpl.monthlyRatios[month - 1] ?? 1.0;
      const actual = Math.round(budget * ratio);

      records.push({
        id: `sample-${year}-${month}-${seq++}`,
        year,
        month,
        department: tpl.department,
        category: tpl.category,
        account: tpl.account,
        budget,
        actual,
      });
    }
  }

  return records;
}
