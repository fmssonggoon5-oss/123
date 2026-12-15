import React, { useState } from 'react';
import {
  Sparkles,
  Copy,
  Check,
  Send,
  TrendingDown,
  TrendingUp,
  AlertCircle,
  CheckSquare,
  MessageSquare,
} from 'lucide-react';
import { AiChatMessage, AiInsightReport } from '../types/finance';
import { formatPercent, formatSignedCurrency } from '../utils/format';

interface AiInsightPanelProps {
  report: AiInsightReport;
  onCopyReport: () => void;
  onAskQuestion: (question: string) => Promise<string>;
}

const QUICK_PROMPTS = [
  '마케팅비 초과가 영업이익에 미친 영향만 요약해 줘',
  '불용 예산 얼마나 남았는지 알려줘',
  '위험 등급 계정 핵심만 정리해 줘',
];

export const AiInsightPanel: React.FC<AiInsightPanelProps> = ({
  report,
  onCopyReport,
  onAskQuestion,
}) => {
  const [copied, setCopied] = useState(false);
  const [question, setQuestion] = useState('');
  const [isAnswering, setIsAnswering] = useState(false);
  const [messages, setMessages] = useState<AiChatMessage[]>([]);

  const handleCopy = () => {
    onCopyReport();
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const submitQuestion = async (rawQ: string) => {
    const trimmed = rawQ.trim();
    if (!trimmed || isAnswering) return;

    const now = new Date().toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' });
    const userMsg: AiChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: trimmed,
      timestamp: now,
    };
    setMessages((prev) => [...prev, userMsg]);
    setQuestion('');
    setIsAnswering(true);

    try {
      const answer = await onAskQuestion(trimmed);
      const aiMsg: AiChatMessage = {
        id: `a-${Date.now() + 1}`,
        role: 'assistant',
        content: answer,
        timestamp: new Date().toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' }),
      };
      setMessages((prev) => [...prev, aiMsg]);
    } finally {
      setIsAnswering(false);
    }
  };

  return (
    <aside className="flex flex-col rounded-xl border border-slate-200/90 bg-white shadow-xs xl:sticky xl:top-20 xl:max-h-[calc(100vh-6rem)]">
      {/* 패널 헤더 */}
      <div className="flex items-center justify-between rounded-t-xl bg-gradient-to-r from-[#003B7A] to-[#0A4D96] px-5 py-4 text-white">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/15">
            <Sparkles className="h-4 w-4 text-amber-300" />
          </div>
          <div>
            <h2 className="text-sm font-bold tracking-tight">AI 재무 인사이트 &amp; 조치 권고</h2>
            <p className="text-[11px] text-blue-100">
              {report.periodLabel} · {report.departmentLabel} 실시간 편차 분석
            </p>
          </div>
        </div>
        <span className="rounded-full bg-white/15 px-2 py-0.5 text-[10px] font-semibold text-blue-50">
          {report.mode === 'gemini-api' ? 'Gemini Live' : 'AI 분석 엔진'}
        </span>
      </div>

      {/* 본문 스크롤 영역 */}
      <div className="flex-1 space-y-5 overflow-y-auto p-5">
        {/* 경영진 핵심 브리핑 */}
        <div className="rounded-lg border border-blue-100 bg-blue-50/50 p-3.5 text-xs leading-relaxed text-slate-700">
          <div className="mb-1 text-[11px] font-bold text-[#003B7A]">Executive Summary</div>
          {report.executiveSummary}
        </div>

        {/* 1. 예산 대비 차이 원인 분석 */}
        <div>
          <h3 className="mb-2.5 flex items-center gap-1.5 text-xs font-bold text-slate-900">
            <span className="flex h-5 w-5 items-center justify-center rounded bg-[#003B7A] text-[10px] text-white">
              1
            </span>
            예산 대비 차이 원인 분석 (영향 상위 3개)
          </h3>
          <div className="space-y-2">
            {report.varianceCauses.map((cause) => {
              const positive = cause.opImpact >= 0;
              return (
                <div
                  key={`${cause.department}-${cause.account}`}
                  className="rounded-lg border border-slate-200/80 bg-[#F5F7FA]/60 p-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      {positive ? (
                        <TrendingUp className="h-3.5 w-3.5 text-[#10B981]" />
                      ) : (
                        <TrendingDown className="h-3.5 w-3.5 text-[#EF4444]" />
                      )}
                      <span className="text-xs font-bold text-slate-900">{cause.account}</span>
                      <span className="text-[10px] text-slate-400">{cause.department}</span>
                    </div>
                    <span
                      className={`text-xs font-bold tabular-nums ${
                        positive ? 'text-[#10B981]' : 'text-[#EF4444]'
                      }`}
                    >
                      {formatSignedCurrency(cause.opImpact)}
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] leading-relaxed text-slate-600">
                    {cause.summary}
                  </p>
                  <div className="mt-1.5 flex items-center gap-3 text-[10px] text-slate-400 tabular-nums">
                    <span>집행률 {formatPercent(cause.rate)}</span>
                    <span>
                      예산 {cause.budget.toLocaleString('ko-KR')} → 실적{' '}
                      {cause.actual.toLocaleString('ko-KR')} 백만원
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* 2. 위험 항목 집중 진단 */}
        <div>
          <h3 className="mb-2.5 flex items-center gap-1.5 text-xs font-bold text-slate-900">
            <span className="flex h-5 w-5 items-center justify-center rounded bg-[#EF4444] text-[10px] text-white">
              2
            </span>
            위험 항목 집중 진단 (Forecast)
          </h3>
          <div className="rounded-lg border border-red-100 bg-red-50/40 p-3.5">
            <div className="flex items-start gap-2 text-xs font-bold text-slate-900">
              <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#EF4444]" />
              <span>{report.riskDiagnosis.headline}</span>
            </div>
            <ul className="mt-2 space-y-1.5 pl-5 text-[11px] leading-relaxed text-slate-600 list-disc">
              {report.riskDiagnosis.details.map((line, i) => (
                <li key={i}>{line}</li>
              ))}
            </ul>
          </div>
        </div>

        {/* 3. 권고 조치 사항 */}
        <div>
          <h3 className="mb-2.5 flex items-center gap-1.5 text-xs font-bold text-slate-900">
            <span className="flex h-5 w-5 items-center justify-center rounded bg-[#1A73E8] text-[10px] text-white">
              3
            </span>
            권고 조치 사항 (Action Items)
          </h3>
          <div className="space-y-2">
            {report.actionItems.map((item) => {
              const priorityStyle =
                item.priority === '긴급'
                  ? 'bg-red-50 text-[#EF4444] ring-red-200'
                  : item.priority === '중요'
                  ? 'bg-amber-50 text-[#F59E0B] ring-amber-200'
                  : 'bg-blue-50 text-[#1A73E8] ring-blue-200';

              return (
                <div
                  key={item.id}
                  className="rounded-lg border border-slate-200/80 bg-white p-3"
                >
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`rounded px-1.5 py-0.5 text-[10px] font-bold ring-1 ${priorityStyle}`}
                    >
                      {item.priority}
                    </span>
                    <span className="text-[10px] font-semibold text-slate-400">
                      {item.category}
                    </span>
                  </div>
                  <div className="mt-1 flex items-start gap-1.5 text-xs font-bold text-slate-900">
                    <CheckSquare className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#003B7A]" />
                    <span>{item.title}</span>
                  </div>
                  <p className="mt-1 pl-5 text-[11px] leading-relaxed text-slate-600">
                    {item.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>

        {/* AI 대화 기록 (질문 시 표시) */}
        {messages.length > 0 && (
          <div className="space-y-2 border-t border-slate-200 pt-4">
            <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-500">
              <MessageSquare className="h-3.5 w-3.5 text-[#1A73E8]" />
              <span>AI 질의응답 내역</span>
            </div>
            <div className="space-y-2">
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`rounded-lg p-3 text-xs leading-relaxed whitespace-pre-line ${
                    msg.role === 'user'
                      ? 'ml-6 bg-[#003B7A] text-white'
                      : 'mr-2 border border-slate-200 bg-[#F5F7FA] text-slate-800'
                  }`}
                >
                  {msg.content}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* 하단 원클릭 복사 & AI 추가 질문 영역 */}
      <div className="space-y-2.5 rounded-b-xl border-t border-slate-200 bg-[#F5F7FA]/80 p-4">
        <button
          type="button"
          onClick={handleCopy}
          className="flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-[#003B7A]/25 bg-white py-2 text-xs font-bold text-[#003B7A] shadow-2xs transition hover:bg-[#003B7A] hover:text-white"
        >
          {copied ? <Check className="h-3.5 w-3.5 text-[#10B981]" /> : <Copy className="h-3.5 w-3.5" />}
          <span>{copied ? '보고서 텍스트가 복사되었습니다' : '분석 리포트 텍스트 복사'}</span>
        </button>

        {/* 추천 질문 칩 */}
        <div className="flex flex-wrap gap-1">
          {QUICK_PROMPTS.map((prompt) => (
            <button
              key={prompt}
              type="button"
              onClick={() => void submitQuestion(prompt)}
              className="cursor-pointer rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[10px] font-medium text-slate-600 transition hover:border-[#1A73E8] hover:text-[#1A73E8]"
            >
              {prompt}
            </button>
          ))}
        </div>

        {/* AI에게 추가 질문하기 입력창 */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void submitQuestion(question);
          }}
          className="flex items-center gap-1.5"
        >
          <input
            type="text"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="AI에게 추가 질문하기 (예: 마케팅비 초과 영향 요약)"
            className="h-9 flex-1 rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-800 placeholder:text-slate-400 focus:border-[#1A73E8] focus:outline-none"
          />
          <button
            type="submit"
            disabled={isAnswering || !question.trim()}
            className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-lg bg-[#1A73E8] text-white transition hover:bg-[#003B7A] disabled:cursor-not-allowed disabled:opacity-50"
            aria-label="질문 전송"
          >
            <Send className="h-4 w-4" />
          </button>
        </form>
      </div>
    </aside>
  );
};
