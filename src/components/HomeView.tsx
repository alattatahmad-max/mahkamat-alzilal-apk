import React from 'react';
import {
  ArrowLeft,
  AlertTriangle,
  CheckCircle2,
  Scale,
  ShieldAlert,
  Star,
} from 'lucide-react';
import { GameView, JudgeProfile, LegalCase } from '../types/game';
import { COURT_IMAGES } from '../data/cases';
import { getLevelProgressPercent, getReputationTier } from '../utils/reputation';
import { SafeImage } from './SafeImage';
import { PWAInstallButton } from './PWAInstallButton';

interface HomeViewProps {
  profile: JudgeProfile;
  nextRecommendedCase: LegalCase | null;
  onStartCase: (caseId: string) => void;
  onGenerateNewCase: () => void;
  onNavigate: (view: GameView) => void;
  onAppeal: () => void;
}

export const HomeView: React.FC<HomeViewProps> = ({
  profile,
  nextRecommendedCase,
  onStartCase,
  onGenerateNewCase,
  onNavigate,
  onAppeal,
}) => {
  const repTier = getReputationTier(profile.reputation);
  const { currentRank, percent, xpNeeded } = getLevelProgressPercent(profile.xp);
  const accuracy =
    profile.totalCasesRuled > 0
      ? Math.round((profile.correctRulings / profile.totalCasesRuled) * 100)
      : 0;

  const repTextColor =
    repTier.tone === 'emerald'
      ? 'text-[#67D4AC]'
      : repTier.tone === 'brass'
      ? 'text-[#C084FC]'
      : repTier.tone === 'amber'
      ? 'text-[#E9D5FF]'
      : 'text-[#EC7B7C]';

  const repBarColor =
    repTier.tone === 'emerald'
      ? 'bg-[#2C9674]'
      : repTier.tone === 'brass'
      ? 'bg-[#38BDF8]'
      : repTier.tone === 'amber'
      ? 'bg-[#A855F7]'
      : 'bg-[#C43F40]';

  return (
    <div className="animate-chamber space-y-10 pb-16">
      {/* Split Hero Section */}
      <section className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 pt-8 lg:pt-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Narrative & Primary Call to Action */}
          <div className="lg:col-span-6 flex flex-col justify-between rounded-xl border border-[#38BDF8]/20 bg-[#172c52] p-7 sm:p-10">
            <div className="space-y-5">
              <div className="flex items-center gap-3">
                <SafeImage
                  src={COURT_IMAGES.emblem}
                  alt="شعار القاضي"
                  className="h-12 w-12 rounded-full border border-[#38BDF8]/45 object-cover shrink-0"
                />
                <div className="flex flex-wrap items-center gap-2 text-xs text-[#7DD3FC]">
                  <span>{currentRank.title}</span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">المستوى {profile.level} / 100</span>
                </div>
              </div>

              <h1 className="font-display text-4xl sm:text-5xl font-bold leading-[1.2] text-[#F0F4FF] [text-wrap:balance]">
                الحقيقة تُنتَزَع من بين الأدلة، وسمعتُك ميزان كل حكم.
              </h1>

              <p className="text-base leading-relaxed text-[#C2CCEE] max-w-prose">
                اجمع الأدلة من مسرح الجريمة، استجوب الشهود لكشف التناقضات الخفية، وأصدر حكمك العادل في قضايا غير محدودة. كلما ارتفع مستواك تزداد القضايا تعقيداً، وكل حكم خاطئ ينقص سمعة القاضي.
              </p>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              {profile.isSuspended ? (
                <button
                  type="button"
                  onClick={onAppeal}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#9E2A2B] px-6 py-3 text-sm font-bold text-[#F0F4FF] hover:bg-[#B33536] transition-colors cursor-pointer"
                >
                  <ShieldAlert className="h-4 w-4" />
                  <span>تقديم استئناف للعودة إلى المنصة</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    if (nextRecommendedCase) {
                      onStartCase(nextRecommendedCase.id);
                    } else {
                      onGenerateNewCase();
                    }
                  }}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#38BDF8] px-6 py-3 text-sm font-bold text-[#0D1D35] hover:bg-[#7DD3FC] transition-colors cursor-pointer"
                >
                  <span>
                    {nextRecommendedCase
                      ? `فتح القضية: ${nextRecommendedCase.title}`
                      : `إنشاء قضية جديدة (مستوى ${profile.level})`}
                  </span>
                  <ArrowLeft className="h-4 w-4" />
                </button>
              )}

              <button
                type="button"
                onClick={onGenerateNewCase}
                disabled={profile.isSuspended}
                className="rounded-lg border border-[#38BDF8]/35 px-5 py-3 text-sm font-medium text-[#C084FC] hover:bg-[#37327C] disabled:opacity-40 transition-colors cursor-pointer"
              >
                قضية جديدة (بلا حدود)
              </button>
            </div>

            <div className="mt-4 pt-4 border-t border-[#38BDF8]/15 flex items-center justify-between gap-3">
              <span className="text-xs text-[#A4BCE3]">
                يعمل بوضع ملء الشاشة ودون إنترنت
              </span>
              <PWAInstallButton className="w-auto" />
            </div>
          </div>

          {/* Hero Courtroom Key Art */}
          <div className="lg:col-span-6 relative min-h-[290px] lg:min-h-[430px] rounded-xl overflow-hidden border border-[#38BDF8]/25">
            <SafeImage
              src={COURT_IMAGES.keyArt}
              alt="قاعة محكمة داكنة ومطرقة قاضٍ تحت أشعة نور"
              className="h-full w-full object-cover"
              fallbackLabel="قاعة المحكمة"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0D1D35]/92 via-[#0D1D35]/25 to-transparent" />
            <div className="absolute bottom-0 right-0 left-0 p-6 flex items-end justify-between gap-4">
              <div>
                <p className="text-xs text-[#C084FC]/90 mb-1">
                  {profile.isSuspended ? 'قرار مجلس القضاء' : 'الرتبة القضائية الحالية'}
                </p>
                <p className="font-display text-2xl font-bold text-[#F0F4FF]">
                  {profile.isSuspended ? 'إيقاف مؤقت عن العمل' : `${profile.rankTitle} · مستوى ${profile.level}`}
                </p>
              </div>
              <div className="text-left shrink-0">
                <p className="text-xs text-[#C5CEF0]">السمعة</p>
                <p className={`font-mono text-2xl font-semibold tabular-nums ${repTextColor}`}>
                  {profile.reputation}/100
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Full-Width 4-Column Status Strip below the hero split */}
        <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Metric 1: Reputation */}
          <div className="rounded-xl border border-[#38BDF8]/20 bg-[#1E335F] p-5">
            <div className="flex items-center justify-between text-xs text-[#BFAFAF] mb-2">
              <span className="text-[#BCC7EC]">سمعة القاضي</span>
              <span className={repTextColor}>{repTier.label}</span>
            </div>
            <div className="flex items-baseline justify-between mb-2">
              <span className="font-mono text-3xl font-semibold text-[#F0F4FF] tabular-nums">
                {profile.reputation}
              </span>
              <span className="font-mono text-xs text-[#9CB4DD] tabular-nums">من 100</span>
            </div>
            <div className="h-2 w-full rounded-full bg-[#40388C] overflow-hidden">
              <div
                className={`h-full transition-all duration-300 ${repBarColor}`}
                style={{ width: `${profile.reputation}%` }}
              />
            </div>
          </div>

          {/* Metric 2: Level & XP */}
          <div className="rounded-xl border border-[#38BDF8]/20 bg-[#1E335F] p-5">
            <div className="flex items-center justify-between text-xs mb-2">
              <span className="text-[#BCC7EC]">المستوى والخبرة</span>
              <span className="text-[#C084FC]">{profile.rankTitle}</span>
            </div>
            <div className="flex items-baseline justify-between mb-2">
              <span className="font-mono text-3xl font-semibold text-[#F0F4FF] tabular-nums">
                {profile.level}
              </span>
              <span className="font-mono text-xs text-[#9CB4DD] tabular-nums">
                {xpNeeded > 0 ? `متبقٍ ${xpNeeded} نقطة` : 'أعلى رتبة'}
              </span>
            </div>
            <div className="h-2 w-full rounded-full bg-[#40388C] overflow-hidden">
              <div
                className="h-full bg-[#38BDF8] transition-all duration-300"
                style={{ width: `${percent}%` }}
              />
            </div>
          </div>

          {/* Metric 3: Solved / Accuracy */}
          <div className="rounded-xl border border-[#38BDF8]/20 bg-[#1E335F] p-5">
            <div className="flex items-center justify-between text-xs mb-2">
              <span className="text-[#BCC7EC]">دقة الأحكام</span>
              <span className="text-[#BCC7EC] tabular-nums">
                {profile.correctRulings}/{profile.totalCasesRuled}
              </span>
            </div>
            <div className="flex items-baseline justify-between">
              <span className="font-mono text-3xl font-semibold text-[#F0F4FF] tabular-nums">
                {accuracy}%
              </span>
              <span className="text-xs text-[#9CB4DD] tabular-nums">
                السلسلة: {profile.currentStreak}
              </span>
            </div>
          </div>

          {/* Metric 4: Stars */}
          <div className="rounded-xl border border-[#38BDF8]/30 bg-[#1E335F] p-5">
            <div className="flex items-center justify-between text-xs mb-2">
              <span className="text-[#BCC7EC]">نجوم العدالة</span>
              <Star className="h-4 w-4 fill-[#38BDF8] text-[#38BDF8]" />
            </div>
            <div className="flex items-baseline justify-between">
              <span className="font-mono text-3xl font-semibold text-[#C084FC] tabular-nums">
                {profile.stars}
              </span>
              <span className="text-xs text-[#9CB4DD] tabular-nums">
                +10 لكل قضية صحيحة
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Editorial 3-Pillar Explanation of Game Rules */}
      <section className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="border-t border-[#38BDF8]/15 pt-10">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <p className="text-xs text-[#7DD3FC] mb-1">قواعد الجلسة والتقييم</p>
              <h2 className="font-display text-3xl font-bold text-[#F0F4FF]">
                كيف يُقاس عدل القاضي في كل قضية
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('PROFILE')}
              className="text-sm text-[#C084FC] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              عرض سلم الرتب والسمعة
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="rounded-xl border border-[#38BDF8]/15 bg-[#1E335F] p-6 space-y-3">
              <Scale className="h-5 w-5 text-[#7DD3FC]" />
              <h3 className="font-display text-xl font-bold text-[#F0F4FF]">
                01. الفحص المعمّق للأدلة
              </h3>
              <p className="text-sm leading-relaxed text-[#C2CCEE]">
                تحوي ملفات القضية مستندات وتقارير جنائية وأدلة مضللة. استخدم الفحص المعمّق لاستخراج التوقيتات المخفية والتواقيع المزوّرة قبل الاستماع للشهود.
              </p>
            </div>

            <div className="rounded-xl border border-[#38BDF8]/15 bg-[#1E335F] p-6 space-y-3">
              <CheckCircle2 className="h-5 w-5 text-[#67D4AC]" />
              <h3 className="font-display text-xl font-bold text-[#F0F4FF]">
                02. مواجهة الشهود وتدرّج الصعوبة
              </h3>
              <p className="text-sm leading-relaxed text-[#C2CCEE]">
                اربط أي شهادة مشكوك فيها بالدليل القاطع لكشف التناقض. كلما ارتفع مستواك تفتح قضايا أصعب تضم حتى ثلاثة مشتبهين وأدلة متشابكة.
              </p>
            </div>

            <div className="rounded-xl border border-[#9E2A2B]/40 bg-[#1E335F] p-6 space-y-3">
              <AlertTriangle className="h-5 w-5 text-[#EC7B7C]" />
              <h3 className="font-display text-xl font-bold text-[#F0F4FF]">
                03. خصم السمعة عند الحكم الخاطئ
              </h3>
              <p className="text-sm leading-relaxed text-[#C2CCEE]">
                إدانة متهم بريء أو إغفال الجاني الحقيقي ينقص سمعة القاضي بشدة (من <span className="font-mono tabular-nums text-[#EC7B7C]">-22</span> حتى <span className="font-mono tabular-nums text-[#EC7B7C]">-56</span> نقطة إضافةً لعقوبة التسرّع والأخطاء)، وكل حكم صحيح يمنحك <span className="font-mono tabular-nums text-[#C084FC]">+10 نجوم</span>.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
