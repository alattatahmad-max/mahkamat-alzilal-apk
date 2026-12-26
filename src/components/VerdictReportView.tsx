import React from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Award,
  CheckCircle2,
  RotateCcw,
  ShieldAlert,
  Star,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import { GameView, LegalCase, VerdictRecord } from '../types/game';

interface VerdictReportViewProps {
  record: VerdictRecord;
  legalCase: LegalCase;
  leveledUp: boolean;
  newLevel: number;
  newRankTitle: string;
  nextUnlockedCase: LegalCase | null;
  onRetryCase: (caseId: string) => void;
  onStartNextCase: (caseId: string) => void;
  onGenerateNewCase: () => void;
  onNavigate: (view: GameView) => void;
  onAppeal: () => void;
}

export const VerdictReportView: React.FC<VerdictReportViewProps> = ({
  record,
  legalCase,
  leveledUp,
  newLevel,
  newRankTitle,
  nextUnlockedCase,
  onRetryCase,
  onStartNextCase,
  onGenerateNewCase,
  onNavigate,
  onAppeal,
}) => {
  const isPositive = record.isCorrect;

  return (
    <div className="animate-chamber mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-8 pb-16 space-y-6">
      {/* Main Stamped Verdict Banner */}
      <div
        className={`rounded-xl border p-7 sm:p-9 space-y-5 ${
          isPositive
            ? 'border-[#2C9674]/50 bg-gradient-to-b from-[#172C25] to-[#192F57]'
            : 'border-[#C43F40]/60 bg-gradient-to-b from-[#2F1818] to-[#192F57]'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs font-mono text-[#C5CEF0]">
              تقرير تدقيق الحكم · قضية {record.caseNumber} · {record.difficultyLabel}
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#F0F4FF]">
              {record.rulingQuality}
            </h1>
          </div>

          <div
            className={`animate-stamp rounded-lg border-2 px-4 py-2 text-center ${
              isPositive
                ? 'border-[#67D4AC] text-[#67D4AC]'
                : 'border-[#EC7B7C] text-[#EC7B7C]'
            }`}
          >
            <p className="font-display text-xl font-bold">
              {isPositive ? 'حكم صحيح' : 'حكم خاطئ'}
            </p>
          </div>
        </div>

        {/* Exact Reputation & Star Impact Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 border-t border-white/10 pt-5">
          <div className="space-y-1">
            <p className="text-xs text-[#BCC7EC]">أثر الحكم على السمعة</p>
            <div className="flex items-center gap-2">
              {record.reputationDelta < 0 ? (
                <TrendingDown className="h-5 w-5 text-[#EC7B7C]" />
              ) : (
                <TrendingUp className="h-5 w-5 text-[#67D4AC]" />
              )}
              <span
                className={`font-mono text-2xl font-bold tabular-nums ${
                  record.reputationDelta < 0
                    ? 'text-[#EC7B7C]'
                    : record.reputationDelta > 0
                    ? 'text-[#67D4AC]'
                    : 'text-[#C084FC]'
                }`}
              >
                {record.reputationDelta > 0
                  ? `+${record.reputationDelta}`
                  : record.reputationDelta}
              </span>
            </div>
            <p className="font-mono text-xs text-[#A4B1DC] tabular-nums">
              من {record.reputationBefore} إلى {record.reputationAfter}
            </p>
          </div>

          <div className="space-y-1">
            <p className="text-xs text-[#BCC7EC]">النجوم المكتسبة</p>
            <div className="flex items-center gap-1.5">
              <Star
                className={`h-5 w-5 ${
                  record.starsEarned > 0
                    ? 'fill-[#38BDF8] text-[#38BDF8]'
                    : 'text-[#7590BF]'
                }`}
              />
              <span
                className={`font-mono text-2xl font-bold tabular-nums ${
                  record.starsEarned > 0 ? 'text-[#C084FC]' : 'text-[#8FA8D4]'
                }`}
              >
                {record.starsEarned > 0 ? `+${record.starsEarned}` : '0'}
              </span>
            </div>
            <p className="text-xs text-[#A4B1DC]">
              {record.starsEarned > 0 ? 'مكافأة حل القضية بنجاح' : 'تُمنح فقط عند الحكم الصحيح'}
            </p>
          </div>

          <div className="space-y-1">
            <p className="text-xs text-[#BCC7EC]">الخبرة المكتسبة</p>
            <p className="font-mono text-2xl font-bold text-[#C084FC] tabular-nums">
              +{record.xpEarned} XP
            </p>
            <p className="text-xs text-[#A4B1DC] tabular-nums">
              التناقضات: {record.contradictionsFound}/{record.totalContradictions}
            </p>
          </div>

          <div className="space-y-1">
            <p className="text-xs text-[#BCC7EC]">حكمك مقابل الحقيقة</p>
            <p className="text-sm font-bold text-[#F0F4FF]">
              {record.chosenSuspectName}
            </p>
            <p className="text-xs text-[#C5CEF0]">
              الحقيقة: {record.actualOutcomeLabel}
            </p>
          </div>
        </div>

        {/* Specific Penalty Breakdowns */}
        {(record.hastyPenaltyApplied || record.mistakePenaltyApplied > 0) && (
          <div className="rounded-lg bg-black/25 border border-white/10 p-3.5 text-xs text-[#D8B4FE] flex items-start gap-2.5">
            <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
            <div className="space-y-1">
              {record.hastyPenaltyApplied && (
                <p>
                  {isPositive
                    ? 'عقوبة التسرّع (-3 سمعة): أصدرت حكماً صحيحاً لكن دون كشف جميع التناقضات وفحص 75% من الأدلة الحاسمة.'
                    : 'عقوبة التسرّع (-8 سمعة): تم إصدار الحكم الخاطئ قبل استكمال فحص الأدلة الحاسمة وكشف تناقضات الشهود.'}
                </p>
              )}
              {record.mistakePenaltyApplied > 0 && (
                <p className="tabular-nums">
                  خصم أخطاء المرافعة (-{record.mistakePenaltyApplied} سمعة): بسبب تقديم {record.courtroomMistakes} اعتراضات غير صحيحة أثناء استجواب الشهود.
                </p>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Level Up Banner */}
      {leveledUp && (
        <div className="rounded-xl border border-[#38BDF8]/50 bg-[#2e2f6e] p-5 flex items-center gap-4">
          <Award className="h-9 w-9 text-[#C084FC] shrink-0" />
          <div>
            <p className="text-xs text-[#C084FC]">ترقية قضائية جديدة</p>
            <h2 className="font-display text-2xl font-bold text-[#F0F4FF]">
              ارتقيت إلى المستوى {newLevel}: {newRankTitle}
            </h2>
            <p className="text-xs text-[#C5CEF0] mt-1">
              فُتحت أمامك قضايا أشد تعقيداً ومخاطر سمعة أعلى.
            </p>
          </div>
        </div>
      )}

      {/* Disbarment / Suspension Alert */}
      {record.isSuspendedAfterVerdict && (
        <div className="rounded-xl border border-[#C43F40]/60 bg-[#2E1616] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <ShieldAlert className="h-6 w-6 text-[#EC7B7C] shrink-0 mt-0.5" />
            <div>
              <h2 className="font-display text-2xl font-bold text-[#FBE9E9]">
                قرار مجلس القضاء: إيقاف عن المنصة
              </h2>
              <p className="text-sm text-[#E5C5C5] mt-1">
                وصلت سمعتك إلى الصفر نتيجة الأحكام الخاطئة. يمكنك تقديم طلب استئناف لإعادة فتح مسيرتك بسمعة 60/100 مع الاحتفاظ بسجلك.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onAppeal}
            className="rounded-lg bg-[#9E2A2B] px-5 py-2.5 text-sm font-bold text-[#F0F4FF] hover:bg-[#B43536] whitespace-nowrap shrink-0 cursor-pointer"
          >
            تقديم الاستئناف
          </button>
        </div>
      )}

      {/* Truth Explanation & Judicial Lesson (Dark Dossier) */}
      <div className="dark-dossier rounded-xl border border-[#38BDF8]/25 p-6 sm:p-8 space-y-5">
        <div>
          <p className="text-xs font-bold text-[#7DD3FC] mb-1">حقيقة القضية الكاملة</p>
          <h2 className="font-display text-2xl font-bold text-[#E8EEFF]">
            {legalCase.solution.truthTitle}
          </h2>
        </div>

        <p className="text-base leading-[1.85] text-[#CAD3F2]">
          {record.truthExplanation}
        </p>

        <div className="rounded-lg border border-[#2C9674]/35 bg-[#10201B] p-4 flex items-start gap-3">
          <CheckCircle2 className="h-5 w-5 text-[#67D4AC] shrink-0 mt-0.5" />
          <div>
            <p className="text-xs font-bold text-[#67D4AC] mb-1">الدرس القضائي</p>
            <p className="text-sm text-[#D6EEE5] leading-relaxed">
              {record.judicialLesson}
            </p>
          </div>
        </div>

        <div className="text-xs text-[#A4BCE3] flex flex-wrap items-center gap-3 pt-1 tabular-nums">
          <span>الأدلة المفحوصة: {record.evidenceInspected}</span>
          <span aria-hidden="true">·</span>
          <span>
            الأدلة الحاسمة التي تم فحصها: {record.decisiveEvidenceChecked}/
            {record.totalDecisiveEvidence}
          </span>
          <span aria-hidden="true">·</span>
          <span>
            التناقضات المكشوفة: {record.contradictionsFound}/{record.totalContradictions}
          </span>
        </div>
      </div>

      {/* Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
        <div className="flex flex-wrap items-center gap-3">
          {!record.isSuspendedAfterVerdict && (
            <button
              type="button"
              onClick={() => onRetryCase(legalCase.id)}
              className="inline-flex items-center gap-2 rounded-lg border border-[#38BDF8]/35 px-5 py-2.5 text-sm font-medium text-[#C084FC] hover:bg-[#2c2e6b] transition-colors cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" />
              <span>إعادة المحاكمة</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => onNavigate('ARCHIVE')}
            className="rounded-lg border border-[#38BDF8]/25 px-5 py-2.5 text-sm text-[#C2CCEE] hover:text-[#F0F4FF] transition-colors cursor-pointer"
          >
            سجل الأحكام
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {!record.isSuspendedAfterVerdict && (
            <button
              type="button"
              onClick={onGenerateNewCase}
              className="inline-flex items-center gap-2 rounded-lg border border-[#38BDF8]/45 px-5 py-2.5 text-sm font-bold text-[#C084FC] hover:bg-[#2c2e6b] transition-colors cursor-pointer"
            >
              <span>قضية جديدة فورية</span>
              <ArrowLeft className="h-4 w-4" />
            </button>
          )}
          {!record.isSuspendedAfterVerdict && nextUnlockedCase && (
            <button
              type="button"
              onClick={() => onStartNextCase(nextUnlockedCase.id)}
              className="inline-flex items-center gap-2 rounded-lg bg-[#38BDF8] px-6 py-3 text-sm font-bold text-[#0D1D35] hover:bg-[#7DD3FC] transition-colors cursor-pointer"
            >
              <span>القضية التالية: {nextUnlockedCase.title}</span>
              <ArrowLeft className="h-4 w-4" />
            </button>
          )}
          {!record.isSuspendedAfterVerdict && !nextUnlockedCase && (
            <button
              type="button"
              onClick={onGenerateNewCase}
              className="inline-flex items-center gap-2 rounded-lg bg-[#38BDF8] px-6 py-3 text-sm font-bold text-[#0D1D35] hover:bg-[#7DD3FC] transition-colors cursor-pointer"
            >
              <span>توليد قضية جديدة بمستواي</span>
              <ArrowLeft className="h-4 w-4" />
            </button>
          )}
          {record.isSuspendedAfterVerdict && (
            <button
              type="button"
              onClick={() => onNavigate('CASES')}
              className="inline-flex items-center gap-2 rounded-lg bg-[#38BDF8] px-6 py-3 text-sm font-bold text-[#0D1D35] hover:bg-[#7DD3FC] transition-colors cursor-pointer"
            >
              <span>العودة إلى أرشيف القضايا</span>
              <ArrowLeft className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
