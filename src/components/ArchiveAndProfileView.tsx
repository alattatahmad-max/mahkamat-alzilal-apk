import React, { useState } from 'react';
import {
  CheckCircle2,
  Loader2,
  LogOut,
  RotateCcw,
  ShieldCheck,
  Star,
  TrendingDown,
  TrendingUp,
  Volume2,
  VolumeX,
  XCircle,
} from 'lucide-react';
import { JudgeProfile, LegalCase } from '../types/game';
import { COURT_IMAGES } from '../data/cases';
import {
  JUDICIAL_RANK_MILESTONES,
  MAX_LEVEL,
  getLevelProgressPercent,
  getReputationTier,
} from '../utils/reputation';
import { SafeImage } from './SafeImage';
import { PWAInstallButton } from './PWAInstallButton';

// ─────────────────────────────────────────────
// Archive View: Past Verdicts & Reputation Audit
// ─────────────────────────────────────────────
interface ArchiveViewProps {
  profile: JudgeProfile;
  cases: LegalCase[];
  onStartCase: (caseId: string) => void;
}

export const ArchiveView: React.FC<ArchiveViewProps> = ({
  profile,
  cases,
  onStartCase,
}) => {
  return (
    <div className="animate-chamber mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-8 pb-16 space-y-8">
      <div className="border-b border-[#C9A255]/15 pb-5 space-y-1">
        <p className="text-xs text-[#D8B56C]">أرشيف الدائرة القضائية</p>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#F6F0E4]">
          سجل الأحكام وتدقيق السمعة
        </h1>
        <p className="text-sm text-[#CFC3B5]">
          يوثّق كل حكم أصدرته، ومدى صوابه، وعدد نقاط السمعة التي أُضيفت أو خُصمت بعده.
        </p>
      </div>

      {profile.verdictHistory.length === 0 ? (
        <div className="rounded-xl border border-[#C9A255]/15 bg-[#1D1916] p-12 text-center space-y-4">
          <p className="text-base text-[#CFC3B5]">
            لم تصدر أي حكم قضائي بعد. افتح أول قضية لبدء بناء سجلك.
          </p>
          <button
            type="button"
            onClick={() => onStartCase(cases[0].id)}
            className="rounded-lg bg-[#C9A255] px-5 py-2.5 text-sm font-bold text-[#14110F] hover:bg-[#D8B56C] cursor-pointer"
          >
            فتح قضية {cases[0].title}
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {profile.verdictHistory.map((v) => (
            <article
              key={v.id}
              className="rounded-xl border border-[#C9A255]/20 bg-[#1D1916] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2 text-xs text-[#B4A696]">
                  <span className="font-mono tabular-nums">قضية {v.caseNumber}</span>
                  <span aria-hidden="true">·</span>
                  <span>{v.difficultyLabel}</span>
                  <span aria-hidden="true">·</span>
                  <span>{v.timestamp}</span>
                </div>
                <div className="flex items-center gap-2">
                  {v.isCorrect ? (
                    <CheckCircle2 className="h-4 w-4 text-[#67D4AC] shrink-0" />
                  ) : (
                    <XCircle className="h-4 w-4 text-[#EC7B7C] shrink-0" />
                  )}
                  <h2 className="font-display text-xl font-bold text-[#F6F0E4]">
                    {v.caseTitle} — {v.rulingQuality}
                  </h2>
                </div>
                <p className="text-xs text-[#CFC3B5]">
                  حكمك: {v.chosenSuspectName} · الحقيقة: {v.actualOutcomeLabel}
                </p>
              </div>

              <div className="flex items-center gap-5 shrink-0 border-t sm:border-t-0 border-[#C9A255]/10 pt-3 sm:pt-0">
                <div className="text-left">
                  <p className="text-[11px] text-[#9E9183]">تغيير السمعة</p>
                  <p
                    className={`font-mono text-lg font-bold tabular-nums inline-flex items-center gap-1 ${
                      v.reputationDelta < 0
                        ? 'text-[#EC7B7C]'
                        : v.reputationDelta > 0
                        ? 'text-[#67D4AC]'
                        : 'text-[#E5CB94]'
                    }`}
                  >
                    {v.reputationDelta < 0 ? (
                      <TrendingDown className="h-4 w-4" />
                    ) : (
                      <TrendingUp className="h-4 w-4" />
                    )}
                    {v.reputationDelta > 0 ? `+${v.reputationDelta}` : v.reputationDelta}
                  </p>
                  <p className="font-mono text-[11px] text-[#8E8173] tabular-nums">
                    {v.reputationBefore} → {v.reputationAfter}
                  </p>
                </div>

                <div className="text-left">
                  <p className="text-[11px] text-[#9E9183]">النجوم</p>
                  <p className={`font-mono text-sm font-semibold tabular-nums inline-flex items-center gap-1 ${(v.starsEarned ?? (v.isCorrect ? 10 : 0)) > 0 ? 'text-[#E5CB94]' : 'text-[#8E8173]'}`}>
                    <Star className={`h-3.5 w-3.5 ${(v.starsEarned ?? (v.isCorrect ? 10 : 0)) > 0 ? 'fill-[#C9A255] text-[#C9A255]' : 'text-[#6E6257]'}`} />
                    {(v.starsEarned ?? (v.isCorrect ? 10 : 0)) > 0 ? `+${v.starsEarned ?? 10}` : '0'}
                  </p>
                </div>

                <div className="text-left">
                  <p className="text-[11px] text-[#9E9183]">الخبرة</p>
                  <p className="font-mono text-sm font-semibold text-[#E5CB94] tabular-nums">
                    +{v.xpEarned} XP
                  </p>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
};

// ─────────────────────────────────────────────
// Profile View: Reputation Trend, Ranks & Account
// ─────────────────────────────────────────────
export interface LinkedGoogleUser {
  displayName: string | null;
  email: string | null;
  photoURL: string | null;
}

interface ProfileViewProps {
  profile: JudgeProfile;
  authUser: LinkedGoogleUser | null;
  authReady: boolean;
  isSyncing: boolean;
  authError: string | null;
  onRename: (newName: string) => void;
  onToggleSound: () => void;
  onResetProfile: () => void;
  onSignInGoogle: () => void;
  onSignOutGoogle: () => void;
}

export const ProfileView: React.FC<ProfileViewProps> = ({
  profile,
  authUser,
  authReady,
  isSyncing,
  authError,
  onRename,
  onToggleSound,
  onResetProfile,
  onSignInGoogle,
  onSignOutGoogle,
}) => {
  const [nameDraft, setNameDraft] = useState(profile.displayName);
  const [savedNotice, setSavedNotice] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  const repTier = getReputationTier(profile.reputation);
  const { currentRank, percent, xpNeeded } = getLevelProgressPercent(profile.xp);

  const handleSaveName = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = nameDraft.trim();
    if (!cleaned) return;
    onRename(cleaned.slice(0, 40));
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2000);
  };

  // Build crisp SVG sparkline for reputation history
  const history = profile.reputationHistory.length >= 2 ? profile.reputationHistory : [100, profile.reputation];
  const chartW = 560;
  const chartH = 140;
  const padX = 16;
  const padY = 18;
  const innerW = chartW - padX * 2;
  const innerH = chartH - padY * 2;

  const points = history.map((val, idx) => {
    const x = padX + (idx / Math.max(1, history.length - 1)) * innerW;
    const y = padY + ((100 - val) / 100) * innerH;
    return { x, y, val };
  });
  const polylineStr = points.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');

  return (
    <div className="animate-chamber mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-8 pb-16 space-y-8">
      {/* Top Profile Identity */}
      <div className="rounded-xl border border-[#C9A255]/25 bg-[#1D1916] p-6 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center gap-6">
        <SafeImage
          src={COURT_IMAGES.emblem}
          alt="شعار القاضي"
          className="h-24 w-24 rounded-full border-2 border-[#C9A255]/55 object-cover shrink-0"
          fallbackLabel="شعار"
        />

        <div className="flex-1 space-y-3 w-full">
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#D8B56C]">
            <span>{currentRank.title}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">المستوى {profile.level}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{profile.xp} XP</span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1 text-[#E5CB94] font-semibold tabular-nums">
              <Star className="h-3.5 w-3.5 fill-[#C9A255] text-[#C9A255]" />
              {profile.stars} نجمة
            </span>
          </div>

          <form onSubmit={handleSaveName} className="flex flex-wrap items-center gap-3">
            <label htmlFor="judge-name-input" className="sr-only">
              اسم القاضي
            </label>
            <input
              id="judge-name-input"
              type="text"
              maxLength={40}
              value={nameDraft}
              onChange={(e) => setNameDraft(e.target.value)}
              className="rounded-lg border border-[#C9A255]/25 bg-[#14110F] px-3.5 py-2 text-base font-display font-bold text-[#F6F0E4] focus:outline-none focus:border-[#C9A255]"
            />
            <button
              type="submit"
              className="rounded-lg border border-[#C9A255]/40 px-4 py-2 text-xs font-bold text-[#E5CB94] hover:bg-[#2A221C] cursor-pointer"
            >
              حفظ الاسم
            </button>
            {savedNotice && (
              <span className="text-xs text-[#67D4AC]">تم الحفظ</span>
            )}
          </form>

          <div className="space-y-1.5 max-w-md">
            <div className="flex items-center justify-between text-xs text-[#B4A696] tabular-nums">
              <span>تقدّم الرتبة القادمة</span>
              <span>{xpNeeded > 0 ? `متبقٍ ${xpNeeded} XP` : 'الحد الأعلى'}</span>
            </div>
            <div className="h-2 rounded-full bg-[#2E2722] overflow-hidden">
              <div
                className="h-full bg-[#C9A255] transition-all duration-300"
                style={{ width: `${percent}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Reputation Trend Chart + Current Standing */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 rounded-xl border border-[#C9A255]/20 bg-[#1D1916] p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display text-2xl font-bold text-[#F6F0E4]">
                مؤشر تطوّر سمعة القاضي
              </h2>
              <p className="text-xs text-[#A89A8A] mt-0.5">
                تتبّع ارتفاع السمعة بالأحكام الصائبة وانخفاضها عند الأخطاء القضائية
              </p>
            </div>
            <span className="font-mono text-2xl font-bold text-[#E5CB94] tabular-nums">
              {profile.reputation}/100
            </span>
          </div>

          <div className="rounded-lg bg-[#14110F] border border-[#C9A255]/10 p-3">
            <svg
              viewBox={`0 0 ${chartW} ${chartH}`}
              className="w-full h-36 overflow-visible"
              role="img"
              aria-label="رسم بياني لمسار سمعة القاضي عبر القضايا"
            >
              {/* Horizontal Guide Lines */}
              {[100, 70, 45, 0].map((val) => {
                const y = padY + ((100 - val) / 100) * innerH;
                return (
                  <g key={val}>
                    <line
                      x1={padX}
                      x2={chartW - padX}
                      y1={y}
                      y2={y}
                      stroke="#332A23"
                      strokeDasharray="4 4"
                      strokeWidth="1"
                    />
                    <text
                      x={padX - 4}
                      y={y + 4}
                      fontSize="10"
                      fill="#8E8173"
                      textAnchor="end"
                      className="font-mono"
                    >
                      {val}
                    </text>
                  </g>
                );
              })}

              <polyline
                fill="none"
                stroke="#C9A255"
                strokeWidth="2.5"
                strokeLinejoin="round"
                strokeLinecap="round"
                points={polylineStr}
              />

              {points.map((pt, i) => (
                <circle
                  key={i}
                  cx={pt.x}
                  cy={pt.y}
                  r="4"
                  fill={pt.val >= 70 ? '#67D4AC' : pt.val >= 45 ? '#C9A255' : '#EC7B7C'}
                  stroke="#14110F"
                  strokeWidth="1.5"
                />
              ))}
            </svg>
          </div>
          <p className="text-xs text-[#CFC3B5] leading-relaxed">
            التصنيف الحالي: <strong className="text-[#F6F0E4]">{repTier.label}</strong> —{' '}
            {repTier.shortDesc}
          </p>
        </div>

        {/* Account & Settings */}
        <div className="lg:col-span-4 space-y-5">
          <div className="rounded-xl border border-[#C9A255]/25 bg-[#1D1916] p-5 space-y-4">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-[#E5CB94]" />
              <h2 className="font-display text-xl font-bold text-[#F6F0E4]">
                حساب Google والمزامنة
              </h2>
            </div>

            {authUser ? (
              <div className="space-y-4">
                <div className="flex items-center gap-3 rounded-lg border border-[#67D4AC]/30 bg-[#14201B] p-3">
                  {authUser.photoURL ? (
                    <img
                      src={authUser.photoURL}
                      alt={authUser.displayName ?? 'صورة حساب Google'}
                      referrerPolicy="no-referrer"
                      className="h-10 w-10 rounded-full border border-[#67D4AC]/45 object-cover shrink-0"
                    />
                  ) : (
                    <div className="h-10 w-10 rounded-full border border-[#67D4AC]/45 bg-[#1D2E27] flex items-center justify-center shrink-0">
                      <CheckCircle2 className="h-5 w-5 text-[#67D4AC]" />
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold text-[#F6F0E4] truncate">
                      {authUser.displayName || 'حساب Google مرتبط'}
                    </p>
                    {authUser.email && (
                      <p className="text-xs text-[#9DBEB0] truncate" dir="ltr">
                        {authUser.email}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2 text-xs text-[#67D4AC]">
                  {isSyncing ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      <span>جارٍ مزامنة النجوم والسجل مع السحابة...</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      <span>متزامن تلقائياً مع السحابة</span>
                    </>
                  )}
                </div>

                <button
                  type="button"
                  onClick={onSignOutGoogle}
                  disabled={isSyncing}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-lg border border-[#C9A255]/35 px-4 py-2.5 text-xs font-bold text-[#E5CB94] hover:bg-[#27211C] disabled:opacity-50 transition-colors cursor-pointer"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span>فصل الحساب (تسجيل الخروج)</span>
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                <p className="text-xs leading-relaxed text-[#CFC3B5]">
                  اربط حسابك في Google لحفظ نجومك ومستوى القاضي وسمعته وسجل الأحكام سحابياً ومزامنتها عبر جميع أجهزتك بأمان.
                </p>
                <button
                  type="button"
                  onClick={onSignInGoogle}
                  disabled={!authReady || isSyncing}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#C9A255] px-4 py-2.5 text-xs font-bold text-[#14110F] hover:bg-[#D8B56C] disabled:opacity-60 transition-colors cursor-pointer"
                >
                  {isSyncing ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>جارٍ الربط والمزامنة...</span>
                    </>
                  ) : (
                    <span>تسجيل الدخول بحساب Google</span>
                  )}
                </button>
              </div>
            )}

            {authError && (
              <p className="rounded-lg border border-[#C43F40]/45 bg-[#2A1717] px-3 py-2 text-xs leading-relaxed text-[#F5B7B7]">
                {authError}
              </p>
            )}
          </div>

          <div className="rounded-xl border border-[#C9A255]/20 bg-[#1D1916] p-5 space-y-4">
            <PWAInstallButton />

            <button
              type="button"
              onClick={onToggleSound}
              className="w-full flex items-center justify-between rounded-lg border border-[#C9A255]/20 px-4 py-2.5 text-sm text-[#F4EFE6] hover:bg-[#27211C] cursor-pointer"
            >
              <span>المؤثرات الصوتية للمحكمة</span>
              {profile.soundEnabled ? (
                <span className="inline-flex items-center gap-1.5 text-xs text-[#67D4AC]">
                  <Volume2 className="h-4 w-4" />
                  <span>مفعّلة</span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 text-xs text-[#A89A8A]">
                  <VolumeX className="h-4 w-4" />
                  <span>مكتومة</span>
                </span>
              )}
            </button>

            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="w-full inline-flex items-center justify-center gap-2 rounded-lg border border-[#9E2A2B]/40 px-4 py-2.5 text-xs text-[#EC7B7C] hover:bg-[#2B1717] cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>إعادة بدء المسيرة القضائية</span>
              </button>
            ) : (
              <div className="space-y-2 rounded-lg border border-[#C43F40]/50 bg-[#2A1717] p-3">
                <p className="text-xs text-[#FBE9E9]">
                  سيتم مسح جميع الأحكام والمستوى وإعادة السمعة إلى 100. هل أنت متأكد؟
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onResetProfile();
                      setConfirmReset(false);
                    }}
                    className="flex-1 rounded bg-[#9E2A2B] py-1.5 text-xs font-bold text-[#F6F0E4] cursor-pointer"
                  >
                    تأكيد المسح
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="flex-1 rounded border border-white/15 py-1.5 text-xs text-[#D5C9BA] cursor-pointer"
                  >
                    إلغاء
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Rank & Difficulty Scaling Ladder */}
      <div className="rounded-xl border border-[#C9A255]/20 bg-[#1D1916] p-6 space-y-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-[#F6F0E4]">
            سلّم الرتب حتى المستوى {MAX_LEVEL}
          </h2>
          <p className="text-xs text-[#A89A8A] mt-0.5">
            مستواك الحالي: {profile.level} من {MAX_LEVEL} · مع كل مستوى جديد ترتفع صعوبة القضايا ومكافآت الخبرة
          </p>
        </div>

        <div className="divide-y divide-[#C9A255]/15">
          {JUDICIAL_RANK_MILESTONES.map((tier) => {
            const reached = profile.level >= tier.minLevel;
            const isCurrent =
              profile.level >= tier.minLevel && profile.level <= tier.maxLevel;
            return (
              <div
                key={tier.label}
                className="py-3 flex flex-wrap items-center justify-between gap-3 text-sm"
              >
                <div className="flex items-center gap-3">
                  <span
                    className={`font-mono min-w-12 px-2 h-7 rounded-md flex items-center justify-center text-xs font-bold tabular-nums ${
                      isCurrent
                        ? 'bg-[#E5CB94] text-[#0D0B0A]'
                        : reached
                        ? 'bg-[#C9A255] text-[#14110F]'
                        : 'bg-[#2A231E] text-[#8E8173]'
                    }`}
                  >
                    {tier.label}
                  </span>
                  <span className={reached ? 'text-[#F6F0E4] font-bold' : 'text-[#9E9183]'}>
                    {tier.title}
                  </span>
                </div>
                <span className="font-mono text-xs text-[#B4A696] tabular-nums">
                  {tier.minXp.toLocaleString('en-US')} XP فأكثر
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
