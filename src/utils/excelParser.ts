import * as XLSX from 'xlsx';
import { BudgetRecord, Category } from '../types/finance';

export interface ParseResult {
  records: BudgetRecord[];
  warnings: string[];
  fileName: string;
}

const HEADER_ALIASES: Record<string, string[]> = {
  month: ['월', 'month', '월(month)', '기준월', '년월', '기간', 'date', 'ym'],
  department: ['부서', 'department', '부서(department)', '본부', '조직', '팀', 'dept'],
  category: ['분류', 'category', '분류(매출/원가/판관비)', '구분', '계정구분', '항목구분', 'type'],
  account: ['계정과목', 'account', '계정과목(account)', '계정', '계정명', '항목'],
  budget: ['예산', 'budget', '예산(budget)', '목표', '계획', '예산액'],
  actual: ['실적', 'actual', '실적(actual)', '집행액', '실적액', '집행'],
};

function normalizeHeader(raw: string): string {
  return raw.toLowerCase().replace(/\s+/g, '').trim();
}

function findColumnKey(headers: string[], field: keyof typeof HEADER_ALIASES): string | null {
  const aliases = HEADER_ALIASES[field];
  for (const h of headers) {
    const norm = normalizeHeader(h);
    if (aliases.some((alias) => norm === alias || norm.includes(alias))) {
      return h;
    }
  }
  return null;
}

function parseMonthAndYear(value: unknown, fallbackYear = 2026): { year: number; month: number } | null {
  if (value === null || value === undefined || value === '') return null;

  if (typeof value === 'number') {
    if (value >= 1 && value <= 12) {
      return { year: fallbackYear, month: Math.round(value) };
    }
    if (value >= 200001 && value <= 210012) {
      const year = Math.floor(value / 100);
      const month = value % 100;
      if (month >= 1 && month <= 12) return { year, month };
    }
  }

  const str = String(value).trim();
  // 2026-11, 2026.11, 2026/11
  const ymMatch = str.match(/(\d{4})[-./년\s]+(\d{1,2})/);
  if (ymMatch) {
    const year = parseInt(ymMatch[1], 10);
    const month = parseInt(ymMatch[2], 10);
    if (month >= 1 && month <= 12) return { year, month };
  }

  // "11월" or "11"
  const mMatch = str.match(/(\d{1,2})/);
  if (mMatch) {
    const month = parseInt(mMatch[1], 10);
    if (month >= 1 && month <= 12) return { year: fallbackYear, month };
  }

  return null;
}

function parseCategory(value: unknown): Category | null {
  const str = String(value ?? '').trim();
  if (!str) return null;
  if (str.includes('매출') || str.toLowerCase().includes('rev') || str.toLowerCase().includes('sales')) {
    return '매출';
  }
  if (str.includes('원가') || str.toLowerCase().includes('cogs') || str.toLowerCase().includes('cost')) {
    return '원가';
  }
  if (str.includes('판관') || str.includes('비용') || str.toLowerCase().includes('sga') || str.toLowerCase().includes('opex')) {
    return '판관비';
  }
  return null;
}

function parseAmount(value: unknown): number {
  if (typeof value === 'number') return Number.isFinite(value) ? value : 0;
  if (value === null || value === undefined) return 0;
  const cleaned = String(value).replace(/[,원\s백만]/g, '').trim();
  const parsed = parseFloat(cleaned);
  return Number.isFinite(parsed) ? parsed : 0;
}

export async function parseBudgetFile(file: File): Promise<ParseResult> {
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: 'array' });
  const firstSheetName = workbook.SheetNames[0];
  if (!firstSheetName) {
    throw new Error('파일에서 시트를 찾을 수 없습니다.');
  }

  const sheet = workbook.Sheets[firstSheetName];
  const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: '' });

  if (rows.length === 0) {
    throw new Error('업로드된 파일에 데이터가 없습니다.');
  }

  const headers = Object.keys(rows[0]);
  const colMonth = findColumnKey(headers, 'month');
  const colDept = findColumnKey(headers, 'department');
  const colCat = findColumnKey(headers, 'category');
  const colAcc = findColumnKey(headers, 'account');
  const colBudget = findColumnKey(headers, 'budget');
  const colActual = findColumnKey(headers, 'actual');

  const missing: string[] = [];
  if (!colMonth) missing.push('월(Month)');
  if (!colDept) missing.push('부서(Department)');
  if (!colCat) missing.push('분류(매출/원가/판관비)');
  if (!colAcc) missing.push('계정과목(Account)');
  if (!colBudget) missing.push('예산(Budget)');
  if (!colActual) missing.push('실적(Actual)');

  if (missing.length > 0) {
    throw new Error(`필수 컬럼이 누락되었습니다: ${missing.join(', ')}`);
  }

  const records: BudgetRecord[] = [];
  const warnings: string[] = [];

  rows.forEach((row, idx) => {
    const parsedDate = parseMonthAndYear(row[colMonth!]);
    const category = parseCategory(row[colCat!]);
    const department = String(row[colDept!] ?? '').trim();
    const account = String(row[colAcc!] ?? '').trim();
    const budget = parseAmount(row[colBudget!]);
    const actual = parseAmount(row[colActual!]);

    if (!parsedDate || !category || !department || !account) {
      warnings.push(`${idx + 2}행: 필수 값 형식 오류로 건너뜀`);
      return;
    }

    records.push({
      id: `upload-${idx + 1}-${Date.now()}`,
      year: parsedDate.year,
      month: parsedDate.month,
      department,
      category,
      account,
      budget,
      actual,
    });
  });

  if (records.length === 0) {
    throw new Error('유효한 손익 데이터를 파싱하지 못했습니다. 표준 양식을 확인해 주세요.');
  }

  return {
    records,
    warnings,
    fileName: file.name,
  };
}

export function downloadStandardTemplate(): void {
  const sampleRows = [
    { '월(Month)': '1월', '부서(Department)': '영업본부', '분류(매출/원가/판관비)': '매출', '계정과목(Account)': '제품매출', '예산(Budget)': 1850, '실적(Actual)': 1920 },
    { '월(Month)': '1월', '부서(Department)': '영업본부', '분류(매출/원가/판관비)': '판관비', '계정과목(Account)': '마케팅·광고선전비', '예산(Budget)': 260, '실적(Actual)': 315 },
    { '월(Month)': '1월', '부서(Department)': '기술운영본부', '분류(매출/원가/판관비)': '원가', '계정과목(Account)': '외주가공비', '예산(Budget)': 410, '실적(Actual)': 472 },
    { '월(Month)': '1월', '부서(Department)': '기술운영본부', '분류(매출/원가/판관비)': '매출', '계정과목(Account)': '신규사업매출', '예산(Budget)': 480, '실적(Actual)': 375 },
    { '월(Month)': '1월', '부서(Department)': '경영지원본부', '분류(매출/원가/판관비)': '판관비', '계정과목(Account)': '급여 및 복리후생', '예산(Budget)': 540, '실적(Actual)': 535 },
    { '월(Month)': '1월', '부서(Department)': '경영지원본부', '분류(매출/원가/판관비)': '판관비', '계정과목(Account)': '교육훈련비', '예산(Budget)': 85, '실적(Actual)': 42 },
  ];

  const worksheet = XLSX.utils.json_to_sheet(sampleRows);
  worksheet['!cols'] = [
    { wch: 12 },
    { wch: 18 },
    { wch: 24 },
    { wch: 22 },
    { wch: 16 },
    { wch: 16 },
  ];

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, '월간손익_표준양식');
  XLSX.writeFile(workbook, 'K-BUDGET_표준양식.xlsx');
}
