import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Gavel,
  Scale,
  ShieldCheck,
} from 'lucide-react';
import { ActiveCaseProgress, JudgeProfile, LegalCase } from '../types/game';
import { COURT_IMAGES } from '../data/cases';
import { SafeImage } from './SafeImage';

interface CourtroomViewProps {
  legalCase: LegalCase;
  profile: JudgeProfile;
  progress: ActiveCaseProgress;
  onIssueVerdict: (verdictType: 'convict_suspect' | 'acquit_all', suspectId?: string) => void;
  onReturnToInvestigation: () => void;
}

export const CourtroomView: React.FC<CourtroomViewProps> = ({
  legalCase,
  profile,
  progress,
  onIssueVerdict,
  onReturnToInvestigation,
}) => {
  const [selectedChoice, setSelectedChoice] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);

  const decisiveChecked = legalCase.solution.decisiveEvidenceIds.filter((id) =>
    progress.inspectedEvidenceIds.includes(id),
  ).length;
  const totalDecisive = legalCase.solution.decisiveEvidenceIds.length;
  const contradictionsFound = progress.exposedStatementIds.length;
  const totalContradictions = legalCase.solution.totalContradictions;
  const isReadyToRule =
    contradictionsFound >= totalContradictions &&
    decisiveChecked >= Math.max(1, Math.ceil(totalDecisive * 0.75));

  const selectedSuspect =
    selectedChoice && selectedChoice !== 'acquit_all'
      ? legalCase.suspects.find((s) => s.id === selectedChoice)
      : undefined;

  const handleConfirm = () => {
    if (!selectedChoice) return;
    if (selectedChoice === 'acquit_all') {
      onIssueVerdict('acquit_all');
    } else {
      onIssueVerdict('convict_suspect', selectedChoice);
    }
  };

  return (
    <div className="animate-chamber mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-8 pb-16 space-y-8">
      {/* Header Banner */}
      <div className="relative rounded-xl overflow-hidden border border-[#C9A255]/25">
        <SafeImage
          src={COURT_IMAGES.gavelSeal}
          alt="مطرقة القاضي وميزان العدالة"
          className="h-48 sm:h-56 w-full object-cover object-center"
          fallbackLabel="منصة النطق بالحكم"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#14110F] via-[#14110F]/65 to-[#14110F]/20" />
        <div className="absolute bottom-0 right-0 left-0 p-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs text-[#E5CB94]">
              جلسة النطق بالحكم النهائي · قضية {legalCase.caseNumber}
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#F6F0E4]">
              {legalCase.title}
            </h1>
          </div>
          <button
            type="button"
            onClick={onReturnToInvestigation}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#C9A255]/40 bg-[#14110F]/80 px-4 py-2 text-xs font-medium text-[#E5CB94] hover:bg-[#241F1B] transition-colors self-start sm:self-auto whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ArrowRight className="h-3.5 w-3.5" />
            <span>العودة لملف التحقيق</span>
          </button>
        </div>
      </div>

      {/* Preparation Readiness Check */}
      <div
        className={`rounded-xl border p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
          isReadyToRule
            ? 'border-[#2C9674]/45 bg-[#152822]'
            : 'border-[#C9A255]/40 bg-[#251E14]'
        }`}
      >
        <div className="flex items-start gap-3">
          {isReadyToRule ? (
            <CheckCircle2 className="h-5 w-5 text-[#67D4AC] shrink-0 mt-0.5" />
          ) : (
            <AlertTriangle className="h-5 w-5 text-[#E5CB94] shrink-0 mt-0.5" />
          )}
          <div className="space-y-1">
            <p className="font-bold text-sm text-[#F6F0E4]">
              {isReadyToRule
                ? 'التحقيق مكتمل بنسبة كافية لإصدار حكم موثّق'
                : 'تنبيه: ما زالت هناك أدلة حاسمة أو تناقضات لم تُكشف'}
            </p>
            <p className="text-xs text-[#D5C9BA] tabular-nums">
              أدلة مجمعة: {progress.collectedEvidenceIds.length}/{legalCase.evidence.length} · الأدلة الحاسمة المفحوصة: {decisiveChecked}/{totalDecisive} · التناقضات المكشوفة:{' '}
              {contradictionsFound}/{totalContradictions} · سمعتك الحالية: {profile.reputation}/100
            </p>
            {progress.hypothesisChoice && (
              <p className="text-[11px] text-[#E5CB94]">
                تم جلب فرضيتك الأولية من دفتر التحضير تلقائياً.
              </p>
            )}
          </div>
        </div>

        <span className="text-xs font-mono text-[#EC7B7C] whitespace-nowrap shrink-0 tabular-nums">
          مخاطرة الخطأ: -{legalCase.wrongfulConvictionPenalty} سمعة
        </span>
      </div>

      {/* Verdict Options */}
      <div className="space-y-4">
        <div className="space-y-1">
          <h2 className="font-display text-2xl font-bold text-[#F6F0E4]">
            اختر منطوق الحكم النهائي
          </h2>
          <p className="text-sm text-[#CFC3B5]">
            حدد ما إذا كنت ستُدين أحد المشتبه بهم أو تُصدر حكماً بالبراءة للجميع.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-3">
          {legalCase.suspects.map((suspect) => {
            const active = selectedChoice === suspect.id;
            return (
              <button
                key={suspect.id}
                type="button"
                onClick={() => {
                  setSelectedChoice(suspect.id);
                  setConfirming(false);
                }}
                className={`w-full text-right rounded-xl border p-5 transition-colors cursor-pointer ${
                  active
                    ? 'border-[#C43F40] bg-[#2D1919]'
                    : 'border-[#C9A255]/20 bg-[#1D1916] hover:border-[#C9A255]/55'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                  <div>
                    <p className="font-display text-2xl font-bold text-[#F6F0E4]">
                      إدانة: {suspect.name}
                    </p>
                    <p className="text-xs text-[#B4A696] mt-0.5">{suspect.role}</p>
                  </div>
                  <span
                    className={`text-xs font-bold ${
                      active ? 'text-[#EC7B7C]' : 'text-[#A89A8A]'
                    }`}
                  >
                    {active ? 'مُختار للحكم' : 'تحديد للإدانة'}
                  </span>
                </div>
                <p className="text-sm text-[#CFC3B5] leading-relaxed">
                  «{suspect.courtroomStatement}»
                </p>
              </button>
            );
          })}

          {/* Acquit All Option */}
          <button
            type="button"
            onClick={() => {
              setSelectedChoice('acquit_all');
              setConfirming(false);
            }}
            className={`w-full text-right rounded-xl border p-5 transition-colors cursor-pointer ${
              selectedChoice === 'acquit_all'
                ? 'border-[#2C9674] bg-[#152822]'
                : 'border-[#C9A255]/20 bg-[#1D1916] hover:border-[#2C9674]/60'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
              <div className="flex items-center gap-2.5">
                <ShieldCheck className="h-5 w-5 text-[#67D4AC]" />
                <div>
                  <p className="font-display text-2xl font-bold text-[#F6F0E4]">
                    {legalCase.suspects.length === 1
                      ? `الحكم ببراءة المتهم (${legalCase.suspects[0].name})`
                      : 'الحكم ببراءة جميع المشتبه بهم'}
                  </p>
                  <p className="text-xs text-[#B4A696] mt-0.5">
                    إسقاط التهم لثبوت البراءة أو عدم كفاية الأدلة القطعية ضدهم
                  </p>
                </div>
              </div>
              <span
                className={`text-xs font-bold ${
                  selectedChoice === 'acquit_all' ? 'text-[#67D4AC]' : 'text-[#A89A8A]'
                }`}
              >
                {selectedChoice === 'acquit_all' ? 'مُختار للحكم' : 'تحديد للبراءة'}
              </span>
            </div>
          </button>
        </div>
      </div>

      {/* Seal Verdict Confirmation */}
      <div className="rounded-xl border border-[#C9A255]/25 bg-[#1D1916] p-6 space-y-4">
        <div className="flex items-start gap-3 text-sm text-[#CFC3B5]">
          <Scale className="h-5 w-5 text-[#C9A255] shrink-0 mt-0.5" />
          <p className="leading-relaxed">
            {selectedChoice === null
              ? 'اختر منطوق الحكم أعلاه ثم أكّد ختمه. بمجرد طرق المطرقة لا يمكن التراجع عن أثر الحكم على سمعة القاضي.'
              : selectedChoice === 'acquit_all'
              ? `أنت على وشك الحكم بالبراءة. إذا ثبت لاحقاً أن أحد المشتبه بهم مذنب فستنقص سمعتك بمقدار -${legalCase.wrongfulAcquittalPenalty} نقطة${!isReadyToRule ? ' مع خصم تسرّع إضافي (-8)' : ''}.`
              : `أنت على وشك إدانة ${selectedSuspect?.name}. إذا ثبتت براءته أو أن الجاني شخص آخر فستنقص سمعتك بمقدار -${legalCase.wrongfulConvictionPenalty}${legalCase.suspects.length > 1 ? ' (وقد يزيد -8 لبقاء الجاني حراً)' : ''}${!isReadyToRule ? ' مع خصم تسرّع إضافي (-8)' : ''}.`}
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
          {!confirming ? (
            <button
              type="button"
              disabled={!selectedChoice}
              onClick={() => setConfirming(true)}
              className="inline-flex items-center gap-2 rounded-lg bg-[#C9A255] px-6 py-3 text-sm font-bold text-[#14110F] hover:bg-[#D8B56C] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              <Gavel className="h-4 w-4" />
              <span>مراجعة وختم الحكم</span>
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={() => setConfirming(false)}
                className="rounded-lg border border-[#C9A255]/30 px-4 py-2.5 text-sm text-[#CFC3B5] hover:text-[#F6F0E4] cursor-pointer"
              >
                تراجع
              </button>
              <button
                type="button"
                onClick={handleConfirm}
                className={`inline-flex items-center gap-2 rounded-lg px-6 py-3 text-sm font-bold text-[#F6F0E4] transition-colors cursor-pointer ${
                  selectedChoice === 'acquit_all'
                    ? 'bg-[#1E6B52] hover:bg-[#258063]'
                    : 'bg-[#9E2A2B] hover:bg-[#B43536]'
                }`}
              >
                <Gavel className="h-4 w-4" />
                <span>تأكيد النطق بالحكم</span>
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
