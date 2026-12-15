import React, { useRef, useState } from 'react';
import { UploadCloud, FileSpreadsheet, CheckCircle2, AlertCircle } from 'lucide-react';

interface FileUploadBarProps {
  dataSourceLabel: string;
  recordCount: number;
  isSample: boolean;
  onFileUpload: (file: File) => Promise<void>;
  errorMessage: string | null;
}

export const FileUploadBar: React.FC<FileUploadBarProps> = ({
  dataSourceLabel,
  recordCount,
  isSample,
  onFileUpload,
  errorMessage,
}) => {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isParsing, setIsParsing] = useState(false);

  const handleFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const file = files[0];
    setIsParsing(true);
    try {
      await onFileUpload(file);
    } finally {
      setIsParsing(false);
      if (inputRef.current) {
        inputRef.current.value = '';
      }
    }
  };

  return (
    <section className="rounded-xl border border-slate-200/80 bg-white px-4 py-3 shadow-xs">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        {/* 드래그 앤 드롭 업로드 영역 */}
        <div
          role="button"
          tabIndex={0}
          onClick={() => inputRef.current?.click()}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              inputRef.current?.click();
            }
          }}
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragging(false);
            void handleFiles(e.dataTransfer.files);
          }}
          className={`flex flex-1 cursor-pointer items-center gap-3 rounded-lg border-2 border-dashed px-4 py-2.5 transition ${
            isDragging
              ? 'border-[#1A73E8] bg-blue-50/70'
              : 'border-slate-200 bg-[#F5F7FA]/70 hover:border-[#1A73E8]/60 hover:bg-blue-50/30'
          }`}
        >
          <input
            ref={inputRef}
            type="file"
            accept=".xlsx,.xls,.csv"
            className="hidden"
            onChange={(e) => void handleFiles(e.target.files)}
          />
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#1A73E8]/10 text-[#1A73E8]">
            <UploadCloud className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-slate-800">
              {isParsing
                ? '손익 데이터를 분석하고 있습니다...'
                : '월별 손익분석(P&L) 엑셀(.xlsx) 또는 CSV 파일을 드래그하거나 클릭하여 업로드'}
            </p>
            <p className="truncate text-xs text-slate-500">
              표준 컬럼: 월(Month), 부서(Department), 분류(매출/원가/판관비), 계정과목(Account), 예산(Budget), 실적(Actual) · 단위: 백만원
            </p>
          </div>
          <span className="hidden shrink-0 rounded-md bg-white px-2.5 py-1 text-xs font-semibold text-[#003B7A] ring-1 ring-slate-200 sm:inline-block">
            파일 선택
          </span>
        </div>

        {/* 현재 로드된 데이터 상태 */}
        <div className="flex shrink-0 items-center gap-2.5 rounded-lg bg-slate-50 px-3.5 py-2.5 ring-1 ring-slate-200/80">
          {isSample ? (
            <FileSpreadsheet className="h-4 w-4 text-[#003B7A]" />
          ) : (
            <CheckCircle2 className="h-4 w-4 text-[#10B981]" />
          )}
          <div className="text-xs">
            <div className="font-semibold text-slate-800">{dataSourceLabel}</div>
            <div className="text-slate-500 tabular-nums">
              총 {recordCount.toLocaleString('ko-KR')}건 반영됨
            </div>
          </div>
        </div>
      </div>

      {errorMessage && (
        <div className="mt-2.5 flex items-center gap-2 rounded-lg bg-red-50 px-3 py-2 text-xs font-medium text-red-700 ring-1 ring-red-200">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}
    </section>
  );
};
