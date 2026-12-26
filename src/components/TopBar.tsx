import React from 'react';
import { Loader2, Star, UserCheck } from 'lucide-react';
import { GameView, JudgeProfile } from '../types/game';
import { COURT_IMAGES } from '../data/cases';
import { SafeImage } from './SafeImage';

export interface TopBarAuthUser {
  displayName: string | null;
  email: string | null;
  photoURL: string | null;
}

interface TopBarProps {
  currentView: GameView;
  onNavigate: (view: GameView) => void;
  profile: JudgeProfile;
  authUser?: TopBarAuthUser | null;
  isSyncing?: boolean;
  onOpenAccountInfo: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  currentView,
  onNavigate,
  profile,
  authUser = null,
  isSyncing = false,
  onOpenAccountInfo,
}) => {
  const navItems: { view: GameView; label: string }[] = [
    { view: 'HOME', label: 'المحكمة' },
    { view: 'CASES', label: 'القضايا' },
    { view: 'ARCHIVE', label: 'السجل' },
    { view: 'PROFILE', label: 'ملف القاضي' },
  ];

  const isNavActive = (view: GameView) => {
    if (currentView === view) return true;
    if (
      view === 'CASES' &&
      (currentView === 'INVESTIGATION' ||
        currentView === 'COURTROOM' ||
        currentView === 'VERDICT_REPORT')
    ) {
      return true;
    }
    return false;
  };

  const shortGoogleName = authUser?.displayName?.trim().split(/\s+/)[0]?.slice(0, 14) || 'حسابي';

  return (
    <header className="sticky top-0 z-40 border-b border-[#38BDF8]/20 bg-[#0D1D35]/95 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
        {/* Zone 1: Emblem-only mark (no game title text) */}
        <button
          type="button"
          onClick={() => onNavigate('HOME')}
          aria-label="العودة إلى ساحة المحكمة"
          className="flex items-center justify-center rounded-full border border-[#38BDF8]/45 p-0.5 hover:border-[#C084FC] transition-colors shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38BDF8]"
        >
          <SafeImage
            src={COURT_IMAGES.emblem}
            alt="شعار المحكمة"
            className="h-9 w-9 rounded-full object-cover"
          />
        </button>

        {/* Zone 2: 4 clean single-line navigation links */}
        <nav
          aria-label="التنقل الرئيسي"
          className="hidden md:flex items-center gap-7 text-sm font-medium"
        >
          {navItems.map((item) => {
            const active = isNavActive(item.view);
            return (
              <button
                key={item.view}
                type="button"
                onClick={() => onNavigate(item.view)}
                className={`relative py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38BDF8] rounded ${
                  active
                    ? 'text-[#C084FC]'
                    : 'text-[#BCC7EC] hover:text-[#EDF2FF]'
                }`}
              >
                {item.label}
                {active && (
                  <span className="absolute right-0 left-0 -bottom-[21px] h-[2px] bg-[#38BDF8]" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Star counter + 1 primary action */}
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('PROFILE')}
            aria-label={`مجموع النجوم: ${profile.stars}`}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#38BDF8]/35 bg-[#1E335F] px-2.5 py-1.5 text-xs font-mono font-semibold text-[#C084FC] hover:border-[#C084FC] transition-colors cursor-pointer tabular-nums"
          >
            <Star className="h-3.5 w-3.5 fill-[#38BDF8] text-[#38BDF8]" />
            <span>{profile.stars}</span>
          </button>
          {profile.isSuspended ? (
            <button
              type="button"
              onClick={onOpenAccountInfo}
              className="rounded-md bg-[#38BDF8] px-4 py-2 text-xs font-bold text-[#13294B] hover:bg-[#7DD3FC] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EDF2FF] focus-visible:ring-offset-2 focus-visible:ring-offset-[#13294B] tabular-nums"
            >
              استئناف الصلاحية
            </button>
          ) : authUser ? (
            <button
              type="button"
              onClick={onOpenAccountInfo}
              aria-label="إدارة حساب Google المرتبط"
              className="inline-flex items-center gap-2 rounded-md border border-[#67D4AC]/45 bg-[#16211D] px-3 py-1.5 text-xs font-bold text-[#D9F6EA] hover:border-[#67D4AC] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#67D4AC]"
            >
              {isSyncing ? (
                <Loader2 className="h-4 w-4 animate-spin text-[#67D4AC]" />
              ) : authUser.photoURL ? (
                <img
                  src={authUser.photoURL}
                  alt={authUser.displayName ?? 'صورة الحساب'}
                  referrerPolicy="no-referrer"
                  className="h-5 w-5 rounded-full object-cover border border-[#67D4AC]/50"
                />
              ) : (
                <UserCheck className="h-4 w-4 text-[#67D4AC]" />
              )}
              <span>{shortGoogleName}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenAccountInfo}
              className="rounded-md bg-[#38BDF8] px-4 py-2 text-xs font-bold text-[#13294B] hover:bg-[#7DD3FC] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EDF2FF] focus-visible:ring-offset-2 focus-visible:ring-offset-[#13294B] tabular-nums"
            >
              ربط Google
            </button>
          )}
        </div>
      </div>

      {/* Compact mobile single-row nav */}
      <div className="flex md:hidden items-center justify-around border-t border-[#38BDF8]/10 px-2 py-2 text-xs">
        {navItems.map((item) => {
          const active = isNavActive(item.view);
          return (
            <button
              key={item.view}
              type="button"
              onClick={() => onNavigate(item.view)}
              className={`px-3 py-1.5 rounded whitespace-nowrap shrink-0 transition-colors ${
                active
                  ? 'text-[#C084FC] font-bold bg-[#2c2e6b]'
                  : 'text-[#BCC7EC]'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </div>
    </header>
  );
};
