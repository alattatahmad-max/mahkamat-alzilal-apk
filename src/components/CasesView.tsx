import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Lock,
  Plus,
  ShieldAlert,
} from 'lucide-react';
import { JudgeProfile, LegalCase } from '../types/game';
import { SafeImage } from './SafeImage';

interface CasesViewProps {
  cases: LegalCase[];
  profile: JudgeProfile;
  onSelectCase: (caseId: string) => void;
  onGenerateNewCase: () => void;
  onAppeal: () => void;
}

type CaseFilter = 'all' | 'unlocked' | 'generated' | 'solved';

export const CasesView: React.FC<CasesViewProps> = ({
  cases,
  profile,
  onSelectCase,
  onGenerateNewCase,
  onAppeal,
}) => {
  const [filter, setFilter] = useState<CaseFilter>('all');

  const generatedCount = cases.filter((c) => c.isGenerated).length;

  const filteredCases = cases.filter((c) => {
    if (filter === 'unlocked') return profile.level >= c.requiredLevel;
    if (filter === 'generated') return Boolean(c.isGenerated);
    if (filter === 'solved') return profile.solvedCaseIds.includes(c.id);
    return true;
  });

  return (
    <div className="animate-chamber mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-8 pb-16 space-y-8">
      {/* Header Row & Interactive Filter Control */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 border-b border-[#C9A255]/15 pb-6">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#D8B56C]">
            <span>المستوى الحالي: {profile.level}</span>
            <span aria-hidden="true">·</span>
            <span>{profile.rankTitle}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">السمعة: {profile.reputation}/100</span>
            <span aria-hidden="true">·</span>
            <span>عدد القضايا: غير محدود</span>
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#F6F0E4]">
            إدارة وأرشيف القضايا
          </h1>
          <p className="text-sm text-[#CFC3B5] max-w-2xl">
            اختر من القضايا المصمّمة يدوياً أو أنشئ عدداً غير محدود من القضايا المتنوعة (إلكترونية، تزوير، حريق، تسميم، اختلاس، مرور، غرفة مغلقة، وتلفيق) المتدرّجة حسب مستواك.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0 self-start lg:self-auto">
          <button
            type="button"
            disabled={profile.isSuspended}
            onClick={onGenerateNewCase}
            className="inline-flex items-center gap-2 rounded-lg bg-[#C9A255] px-4 py-2 text-xs sm:text-sm font-bold text-[#0D0B0A] hover:bg-[#D8B56C] disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span>قضية جديدة (مستوى {profile.level})</span>
          </button>

          <div className="flex items-center gap-1 rounded-lg bg-[#171412] border border-[#C9A255]/20 p-1">
            {(
              [
                { id: 'all', label: 'الكل' },
                { id: 'unlocked', label: 'المتاحة' },
                { id: 'generated', label: `مولّدة (${generatedCount})` },
                { id: 'solved', label: 'المحسومة' },
              ] as { id: CaseFilter; label: string }[]
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  filter === tab.id
                    ? 'bg-[#2B241D] text-[#E5CB94] font-bold'
                    : 'text-[#CFC3B5] hover:text-[#F6F0E4]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Suspension Notice if Reputation Hit Zero */}
      {profile.isSuspended && (
        <div className="rounded-xl border border-[#C43F40]/50 bg-[#2A1717] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <ShieldAlert className="h-6 w-6 text-[#EC7B7C] shrink-0 mt-0.5" />
            <div>
              <h2 className="font-display text-xl font-bold text-[#FBE9E9]">
                تم إيقافك مؤقتاً عن النظر في القضايا
              </h2>
              <p className="text-sm text-[#E5C5C5] mt-1">
                انخفضت سمعة القاضي إلى الصفر بعد تكرار الأحكام الخاطئة. قدّم استئنافاً لإعادة السمعة إلى 60/100 والعودة إلى منصة القضاء.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onAppeal}
            className="rounded-lg bg-[#9E2A2B] px-5 py-2.5 text-sm font-bold text-[#F6F0E4] hover:bg-[#B33536] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            تقديم طلب الاستئناف
          </button>
        </div>
      )}

      {/* Case Grid */}
      {filteredCases.length === 0 ? (
        <div className="rounded-xl border border-[#C9A255]/15 bg-[#171412] p-12 text-center space-y-4">
          <p className="text-[#CFC3B5] text-sm">
            {filter === 'generated'
              ? 'لم تنشئ أي قضية إضافية بعد. يمكنك توليد عدد غير محدود من القضايا الجديدة المتدرّجة حسب مستواك!'
              : 'لا توجد قضايا مطابقة للتصفية الحالية.'}
          </p>
          {filter === 'generated' && !profile.isSuspended && (
            <button
              type="button"
              onClick={onGenerateNewCase}
              className="inline-flex items-center gap-2 rounded-lg bg-[#C9A255] px-5 py-2.5 text-sm font-bold text-[#0D0B0A] hover:bg-[#D8B56C] cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              <span>إنشاء أول قضية جديدة</span>
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredCases.map((legalCase) => {
            const isUnlocked = profile.level >= legalCase.requiredLevel;
            const isSolved = profile.solvedCaseIds.includes(legalCase.id);
            const isMastered = profile.masteredCaseIds.includes(legalCase.id);
            const canOpen = isUnlocked && !profile.isSuspended;

            return (
              <article
                key={legalCase.id}
                className={`flex flex-col rounded-xl overflow-hidden border transition-colors ${
                  canOpen
                    ? 'border-[#C9A255]/25 bg-[#171412] hover:border-[#C9A255]/60'
                    : 'border-[#C9A255]/10 bg-[#13100E] opacity-85'
                }`}
              >
                {/* Cover Media */}
                <div className="relative h-40 overflow-hidden">
                  <SafeImage
                    src={legalCase.coverImage}
                    alt={legalCase.title}
                    className={`h-full w-full object-cover ${!isUnlocked ? 'grayscale brightness-50' : 'brightness-75'}`}
                    fallbackLabel={legalCase.title}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#171412] via-[#171412]/35 to-transparent" />
                  <div className="absolute bottom-3 right-4 left-4 flex items-center justify-between text-xs gap-2">
                    <span className="font-mono text-[#E5CB94] tabular-nums shrink-0">
                      قضية {legalCase.caseNumber}
                    </span>
                    <span className="text-[#EAE0D2] truncate">
                      {legalCase.caseCategory
                        ? `${legalCase.caseCategory} · ${legalCase.difficultyLabel}`
                        : legalCase.difficultyLabel}
                    </span>
                  </div>
                </div>

                {/* Card Body */}
                <div className="flex flex-1 flex-col p-5 space-y-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#A89A8A] mb-1.5">
                      <span>المستوى {legalCase.requiredLevel}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{legalCase.suspects.length} مشتبه</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{legalCase.evidence.length} أدلة</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{legalCase.solution.totalContradictions} تناقض</span>
                    </div>
                    <h2 className="font-display text-2xl font-bold text-[#F6F0E4]">
                      {legalCase.title}
                    </h2>
                    <p className="text-sm text-[#CFC3B5] leading-relaxed mt-1.5">
                      {legalCase.subtitle}
                    </p>
                  </div>

                  {/* Difficulty Bars & Reputation Stake */}
                  <div className="space-y-2 border-t border-[#C9A255]/15 pt-3 mt-auto text-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-[#A89A8A]">درجة التعقيد</span>
                      <div className="flex items-center gap-1" aria-label={`صعوبة ${legalCase.difficultyScore} من 5`}>
                        {[1, 2, 3, 4, 5].map((n) => (
                          <span
                            key={n}
                            className={`h-1.5 w-4 rounded-sm ${
                              n <= legalCase.difficultyScore
                                ? 'bg-[#C9A255]'
                                : 'bg-[#2B241E]'
                            }`}
                          />
                        ))}
                      </div>
                    </div>

                    <div className="flex items-center justify-between">
                      <span className="text-[#A89A8A]">مخاطرة الحكم الخاطئ</span>
                      <span className="inline-flex items-center gap-1 font-mono text-[#EC7B7C] tabular-nums">
                        <AlertTriangle className="h-3.5 w-3.5" />
                        -{legalCase.wrongfulConvictionPenalty} سمعة
                      </span>
                    </div>

                    <div className="flex items-center justify-between">
                      <span className="text-[#A89A8A]">مكافأة العدل</span>
                      <span className="font-mono text-[#67D4AC] tabular-nums">
                        +{legalCase.reputationGainOnCorrect} سمعة · +{legalCase.baseXpReward} XP
                      </span>
                    </div>
                  </div>

                  {/* Action Footer */}
                  <div className="pt-2">
                    {!isUnlocked ? (
                      <div className="flex items-center justify-center gap-2 rounded-lg border border-[#C9A255]/15 bg-[#0F0C0A]/70 px-4 py-2.5 text-xs text-[#A89A8A]">
                        <Lock className="h-3.5 w-3.5" />
                        <span>تُفتح عند المستوى {legalCase.requiredLevel}</span>
                      </div>
                    ) : (
                      <button
                        type="button"
                        disabled={profile.isSuspended}
                        onClick={() => onSelectCase(legalCase.id)}
                        className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#C9A255] px-4 py-2.5 text-sm font-bold text-[#0D0B0A] hover:bg-[#D8B56C] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                      >
                        {isMastered ? (
                          <>
                            <CheckCircle2 className="h-4 w-4" />
                            <span>إعادة النظر في القضية</span>
                          </>
                        ) : isSolved ? (
                          <span>إعادة المحاكمة لتحسين السمعة</span>
                        ) : (
                          <>
                            <span>بدء التحقيق</span>
                            <ArrowLeft className="h-4 w-4" />
                          </>
                        )}
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
