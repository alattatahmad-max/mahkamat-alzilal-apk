/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { CheckCircle2, Loader2, LogOut, ShieldCheck, Star, X } from 'lucide-react';
import {
  ActiveCaseProgress,
  GameView,
  JudgeProfile,
  LegalCase,
  VerdictRecord,
} from './types/game';
import { LEGAL_CASES } from './data/cases';
import { generateProceduralCase } from './data/caseGenerator';
import {
  appealReinstatement,
  clearCaseProgress,
  createDefaultProfile,
  createEmptyCaseProgress,
  loadAllCaseProgress,
  loadCaseSequence,
  loadGeneratedCases,
  loadJudgeProfile,
  saveCaseProgress,
  saveCaseSequence,
  saveGeneratedCases,
  saveJudgeProfile,
} from './storage/judgeStore';
import { evaluateVerdict } from './utils/reputation';
import { courtroomAudio } from './utils/sound';
import { TopBar } from './components/TopBar';
import { HomeView } from './components/HomeView';
import { CasesView } from './components/CasesView';
import { InvestigationView } from './components/InvestigationView';
import { CourtroomView } from './components/CourtroomView';
import { VerdictReportView } from './components/VerdictReportView';
import { ArchiveView, ProfileView } from './components/ArchiveAndProfileView';
import { OfflineIndicator } from './components/OfflineIndicator';
import { UpdateModal } from './components/UpdateModal';
import { UpdateDownloadPage } from './components/UpdateDownloadPage';
import { AppVersionInfo, checkForAppUpdate } from './services/updateChecker';
import { auth, signInWithGoogle, signOutUser } from './firebase';
import {
  resetCloudProfile,
  syncAppealToCloud,
  syncOnSignIn,
  syncProfilePrefsToCloud,
  syncVerdictToCloud,
} from './services/cloudSync';

function mapAuthErrorToArabic(error: unknown): string {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code)
      : '';
  const message =
    error instanceof Error
      ? error.message
      : typeof error === 'string'
      ? error
      : '';

  if (
    code === 'auth/popup-closed-by-user' ||
    /cancel|canceled|cancelled/i.test(message)
  ) {
    return 'تم إلغاء تسجيل الدخول قبل اختيار الحساب.';
  }
  if (code === 'auth/cancelled-popup-request') {
    return '';
  }
  if (code === 'auth/popup-blocked') {
    return 'تم حظر نافذة تسجيل الدخول المنبثقة. يرجى السماح بالنوافذ المنبثقة والمحاولة مجدداً.';
  }
  if (code === 'auth/network-request-failed' || /network/i.test(message)) {
    return 'تعذّر الاتصال بخوادم Google. تحقق من اتصالك بالإنترنت.';
  }
  if (
    code === 'auth/missing-id-token' ||
    /DEVELOPER_ERROR|NoCredentialException|10:|default_web_client_id|reauth/i.test(message)
  ) {
    return 'يلزم إكمال ربط بصمة SHA-1 وملف google-services.json في إعدادات Firebase لتفعيل تسجيل الدخول الأصلي بحساب Google داخل الـ APK. بياناتك محفوظة محلياً بأمان.';
  }
  if (code === 'auth/unauthorized-domain') {
    return 'هذا النطاق غير مصرّح له حالياً بتسجيل الدخول. لا يزال تقدّمك محفوظاً محلياً.';
  }
  return 'تعذّر إتمام المزامنة أو تسجيل الدخول بحساب Google حالياً. حاول مجدداً.';
}

function isApkDownloadRoute(): boolean {
  if (typeof window === 'undefined') return false;
  const path = window.location.pathname.replace(/\/+$/, '');
  if (path === '/update' || path === '/update.html') return true;
  const params = new URLSearchParams(window.location.search);
  return params.has('update');
}

export default function App() {
  if (isApkDownloadRoute()) {
    return <UpdateDownloadPage />;
  }
  return <GameApp />;
}

function GameApp() {
  const [profile, setProfile] = useState<JudgeProfile>(() => loadJudgeProfile());
  const [generatedCases, setGeneratedCases] = useState<LegalCase[]>(() =>
    loadGeneratedCases(),
  );
  const [caseSequence, setCaseSequence] = useState<number>(() => loadCaseSequence());
  const [currentView, setCurrentView] = useState<GameView>('HOME');
  const [activeCaseId, setActiveCaseId] = useState<string | null>(null);
  const [caseProgressMap, setCaseProgressMap] = useState<Record<string, ActiveCaseProgress>>(
    () => loadAllCaseProgress(),
  );
  const [lastVerdictResult, setLastVerdictResult] = useState<{
    record: VerdictRecord;
    leveledUp: boolean;
  } | null>(null);
  const [showAccountModal, setShowAccountModal] = useState(false);
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [availableUpdate, setAvailableUpdate] = useState<AppVersionInfo | null>(null);
  const [updateDismissed, setUpdateDismissed] = useState(false);

  const profileRef = useRef<JudgeProfile>(profile);
  const lastSyncedUidRef = useRef<string | null>(null);

  useEffect(() => {
    profileRef.current = profile;
  }, [profile]);

  // Sync audio preference
  useEffect(() => {
    courtroomAudio.setEnabled(profile.soundEnabled);
  }, [profile.soundEnabled]);

  // Check for a newer standalone Android APK on launch and resume (no-op on web/PWA)
  useEffect(() => {
    let active = true;
    const runCheck = () => {
      checkForAppUpdate().then((info) => {
        if (active && info) {
          setAvailableUpdate(info);
        }
      });
    };
    runCheck();
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        runCheck();
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      active = false;
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, []);

  // Persist judge profile locally
  useEffect(() => {
    saveJudgeProfile(profile);
  }, [profile]);

  // Observe Firebase Google authentication state and sync cloud profile
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setAuthReady(true);
      if (!user) {
        setAuthUser(null);
        lastSyncedUidRef.current = null;
        return;
      }

      setAuthUser(user);
      if (!user.emailVerified) {
        setAuthError('يرجى استخدام حساب Google موثّق لتفعيل المزامنة السحابية.');
        return;
      }

      if (lastSyncedUidRef.current === user.uid) {
        return;
      }

      setIsSyncing(true);
      setAuthError(null);
      try {
        const merged = await syncOnSignIn(
          user.uid,
          profileRef.current,
          user.displayName,
        );
        lastSyncedUidRef.current = user.uid;
        setProfile(merged);
        saveJudgeProfile(merged);
      } catch (error) {
        console.error('Cloud sign-in sync failed:', error);
        setAuthError('تم ربط الحساب، لكن تعذّرت مزامنة السجل الآن. سيتم حفظ تقدّمك محلياً حتى يعود الاتصال.');
      } finally {
        setIsSyncing(false);
      }
    });

    return () => unsubscribe();
  }, []);

  // Persist generated cases and counter
  useEffect(() => {
    saveGeneratedCases(generatedCases);
  }, [generatedCases]);

  useEffect(() => {
    saveCaseSequence(caseSequence);
  }, [caseSequence]);

  const allCases = useMemo(
    () => [...generatedCases, ...LEGAL_CASES],
    [generatedCases],
  );

  const activeCase = useMemo(
    () => allCases.find((c) => c.id === activeCaseId) ?? null,
    [allCases, activeCaseId],
  );

  const activeProgress: ActiveCaseProgress | null = useMemo(() => {
    if (!activeCaseId) return null;
    return caseProgressMap[activeCaseId] ?? createEmptyCaseProgress(activeCaseId);
  }, [activeCaseId, caseProgressMap]);

  const nextRecommendedCase = useMemo(() => {
    const unlockedUnsolved = allCases.find(
      (c) =>
        profile.level >= c.requiredLevel &&
        !profile.masteredCaseIds.includes(c.id),
    );
    if (unlockedUnsolved) return unlockedUnsolved;
    return null;
  }, [allCases, profile.level, profile.masteredCaseIds]);

  const nextUnlockedAfterCurrent = useMemo(() => {
    if (!activeCaseId) return null;
    const currentIdx = allCases.findIndex((c) => c.id === activeCaseId);
    for (let i = currentIdx + 1; i < allCases.length; i++) {
      if (
        profile.level >= allCases[i].requiredLevel &&
        !profile.masteredCaseIds.includes(allCases[i].id)
      ) {
        return allCases[i];
      }
    }
    return null;
  }, [allCases, activeCaseId, profile.level, profile.masteredCaseIds]);

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleNavigate = (view: GameView) => {
    setCurrentView(view);
    scrollToTop();
  };

  const handleStartCase = (caseId: string) => {
    if (profile.isSuspended) {
      setCurrentView('CASES');
      return;
    }
    const targetCase = allCases.find((c) => c.id === caseId);
    if (!targetCase || profile.level < targetCase.requiredLevel) return;

    courtroomAudio.playGavel(1);
    setActiveCaseId(caseId);
    setCaseProgressMap((prev) => {
      if (prev[caseId]) return prev;
      const fresh = createEmptyCaseProgress(caseId);
      saveCaseProgress(caseId, fresh);
      return { ...prev, [caseId]: fresh };
    });
    setCurrentView('INVESTIGATION');
    scrollToTop();
  };

  /** Generates a brand-new unique procedural case matching player's current level (unlimited!) */
  const handleGenerateNewCase = () => {
    if (profile.isSuspended) {
      setCurrentView('CASES');
      return;
    }
    const seq = caseSequence;
    const newCase = generateProceduralCase(seq, profile.level);
    setCaseSequence(seq + 1);
    setGeneratedCases((prev) => [newCase, ...prev].slice(0, 24));

    const fresh = createEmptyCaseProgress(newCase.id);
    saveCaseProgress(newCase.id, fresh);
    setCaseProgressMap((prev) => ({ ...prev, [newCase.id]: fresh }));

    courtroomAudio.playGavel(1);
    setActiveCaseId(newCase.id);
    setCurrentView('INVESTIGATION');
    scrollToTop();
  };

  const handleRetryCase = (caseId: string) => {
    if (profile.isSuspended) return;
    const fresh = createEmptyCaseProgress(caseId);
    saveCaseProgress(caseId, fresh);
    setCaseProgressMap((prev) => ({ ...prev, [caseId]: fresh }));
    setActiveCaseId(caseId);
    courtroomAudio.playGavel(1);
    setCurrentView('INVESTIGATION');
    scrollToTop();
  };

  const handleUpdateProgress = (next: ActiveCaseProgress) => {
    setCaseProgressMap((prev) => ({ ...prev, [next.caseId]: next }));
    saveCaseProgress(next.caseId, next);
  };

  const handleIssueVerdict = (
    verdictType: 'convict_suspect' | 'acquit_all',
    suspectId?: string,
  ) => {
    if (!activeCase || !activeProgress) return;

    const result = evaluateVerdict({
      legalCase: activeCase,
      profile,
      progress: activeProgress,
      chosenVerdictType: verdictType,
      chosenSuspectId: suspectId,
    });

    courtroomAudio.playGavel(2);
    window.setTimeout(() => {
      if (result.record.isCorrect) {
        courtroomAudio.playJusticeSuccess();
      } else {
        courtroomAudio.playWrongVerdict();
      }
    }, 360);

    setProfile(result.updatedProfile);
    setLastVerdictResult({
      record: result.record,
      leveledUp: result.leveledUp,
    });

    if (authUser && authUser.emailVerified) {
      setIsSyncing(true);
      syncVerdictToCloud(authUser.uid, result.updatedProfile, result.record)
        .then(() => setAuthError(null))
        .catch((error) => {
          console.error('Cloud verdict sync failed:', error);
          setAuthError('حُفظ الحكم محلياً، وتعذّرت مزامنته مع السحابة حالياً.');
        })
        .finally(() => setIsSyncing(false));
    }

    clearCaseProgress(activeCase.id);
    setCaseProgressMap((prev) => {
      const next = { ...prev };
      delete next[activeCase.id];
      return next;
    });

    setCurrentView('VERDICT_REPORT');
    scrollToTop();
  };

  const handleAppeal = () => {
    const reinstated = appealReinstatement(profile);
    courtroomAudio.playGavel(1);
    setProfile(reinstated);

    if (authUser && authUser.emailVerified) {
      setIsSyncing(true);
      syncAppealToCloud(authUser.uid, reinstated)
        .then(() => setAuthError(null))
        .catch((error) => {
          console.error('Cloud appeal sync failed:', error);
          setAuthError('تم استئناف الصلاحية محلياً، وتعذّرت المزامنة السحابية حالياً.');
        })
        .finally(() => setIsSyncing(false));
    }

    setCurrentView('CASES');
    scrollToTop();
  };

  const handleRename = (newName: string) => {
    const nextSound = profileRef.current.soundEnabled;
    setProfile((prev) => ({
      ...prev,
      displayName: newName,
      lastUpdatedAt: new Date().toISOString(),
    }));

    if (authUser && authUser.emailVerified) {
      setIsSyncing(true);
      syncProfilePrefsToCloud(authUser.uid, newName, nextSound)
        .then(() => setAuthError(null))
        .catch((error) => {
          console.error('Cloud rename sync failed:', error);
          setAuthError('حُفظ الاسم محلياً، وتعذّرت مزامنته مع السحابة.');
        })
        .finally(() => setIsSyncing(false));
    }
  };

  const handleToggleSound = () => {
    const current = profileRef.current;
    const nextEnabled = !current.soundEnabled;
    courtroomAudio.setEnabled(nextEnabled);
    if (nextEnabled) courtroomAudio.playInspect();
    setProfile((prev) => ({
      ...prev,
      soundEnabled: nextEnabled,
    }));

    if (authUser && authUser.emailVerified) {
      syncProfilePrefsToCloud(authUser.uid, current.displayName, nextEnabled)
        .catch((error) => {
          console.error('Cloud sound pref sync failed:', error);
        });
    }
  };

  const handleResetProfile = () => {
    const fresh = createDefaultProfile(profile.displayName);
    setProfile(fresh);
    saveJudgeProfile(fresh);
    setGeneratedCases([]);
    setCaseSequence(1);
    setCaseProgressMap({});
    setActiveCaseId(null);
    setLastVerdictResult(null);
    try {
      window.localStorage.removeItem('mizan_active_cases_v1');
      window.localStorage.removeItem('mizan_generated_cases_v1');
      window.localStorage.removeItem('mizan_generated_seq_v1');
    } catch {
      // ignore
    }

    if (authUser && authUser.emailVerified) {
      setIsSyncing(true);
      resetCloudProfile(authUser.uid, fresh)
        .then(() => setAuthError(null))
        .catch((error) => {
          console.error('Cloud reset failed:', error);
          setAuthError('أُعيد ضبط الحساب محلياً، وتعذّر مسح السجل السحابي الآن.');
        })
        .finally(() => setIsSyncing(false));
    }

    setCurrentView('HOME');
    scrollToTop();
  };

  const handleSignInGoogle = async () => {
    setAuthError(null);
    setIsSyncing(true);
    try {
      await signInWithGoogle();
      // onAuthStateChanged will run syncOnSignIn and clear isSyncing
    } catch (error) {
      const msg = mapAuthErrorToArabic(error);
      if (msg) setAuthError(msg);
      setIsSyncing(false);
    }
  };

  const handleSignOutGoogle = async () => {
    setAuthError(null);
    setIsSyncing(true);
    try {
      await signOutUser();
      lastSyncedUidRef.current = null;
      setAuthUser(null);
    } catch (error) {
      console.error('Sign out failed:', error);
      setAuthError('تعذّر تسجيل الخروج حالياً. حاول مرة أخرى.');
    } finally {
      setIsSyncing(false);
    }
  };

  const linkedUserSummary = authUser
    ? {
        displayName: authUser.displayName,
        email: authUser.email,
        photoURL: authUser.photoURL,
      }
    : null;

  return (
    <div className="min-h-screen flex flex-col bg-transparent text-[#E8EEFF]">
      <TopBar
        currentView={currentView}
        onNavigate={handleNavigate}
        profile={profile}
        authUser={linkedUserSummary}
        isSyncing={isSyncing}
        onOpenAccountInfo={() => {
          if (profile.isSuspended) {
            handleAppeal();
          } else {
            setAuthError(null);
            setShowAccountModal(true);
          }
        }}
      />

      <main className="flex-1">
        {currentView === 'HOME' && (
          <HomeView
            profile={profile}
            nextRecommendedCase={nextRecommendedCase}
            onStartCase={handleStartCase}
            onGenerateNewCase={handleGenerateNewCase}
            onNavigate={handleNavigate}
            onAppeal={handleAppeal}
          />
        )}

        {currentView === 'CASES' && (
          <CasesView
            cases={allCases}
            profile={profile}
            onSelectCase={handleStartCase}
            onGenerateNewCase={handleGenerateNewCase}
            onAppeal={handleAppeal}
          />
        )}

        {currentView === 'INVESTIGATION' && activeCase && activeProgress && (
          <InvestigationView
            legalCase={activeCase}
            progress={activeProgress}
            onUpdateProgress={handleUpdateProgress}
            onEnterCourtroom={() => {
              courtroomAudio.playGavel(1);
              setCurrentView('COURTROOM');
              scrollToTop();
            }}
            onBackToCases={() => handleNavigate('CASES')}
          />
        )}

        {currentView === 'COURTROOM' && activeCase && activeProgress && (
          <CourtroomView
            legalCase={activeCase}
            profile={profile}
            progress={activeProgress}
            onIssueVerdict={handleIssueVerdict}
            onReturnToInvestigation={() => {
              setCurrentView('INVESTIGATION');
              scrollToTop();
            }}
          />
        )}

        {currentView === 'VERDICT_REPORT' && lastVerdictResult && activeCase && (
          <VerdictReportView
            record={lastVerdictResult.record}
            legalCase={activeCase}
            leveledUp={lastVerdictResult.leveledUp}
            newLevel={profile.level}
            newRankTitle={profile.rankTitle}
            nextUnlockedCase={nextUnlockedAfterCurrent}
            onRetryCase={handleRetryCase}
            onStartNextCase={handleStartCase}
            onGenerateNewCase={handleGenerateNewCase}
            onNavigate={handleNavigate}
            onAppeal={handleAppeal}
          />
        )}

        {currentView === 'ARCHIVE' && (
          <ArchiveView
            profile={profile}
            cases={allCases}
            onStartCase={handleStartCase}
          />
        )}

        {currentView === 'PROFILE' && (
          <ProfileView
            profile={profile}
            authUser={linkedUserSummary}
            authReady={authReady}
            isSyncing={isSyncing}
            authError={authError}
            onRename={handleRename}
            onToggleSound={handleToggleSound}
            onResetProfile={handleResetProfile}
            onSignInGoogle={handleSignInGoogle}
            onSignOutGoogle={handleSignOutGoogle}
          />
        )}
      </main>

      <footer className="border-t border-[#38BDF8]/15 py-6 text-center text-xs text-[#8FA8D4]">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-center gap-x-3 gap-y-1 px-4">
          <span>
            {authUser
              ? 'قضايا متجددة بلا حدود · تقدّمك ونجومك محفوظة ومتزامنة مع حساب Google.'
              : 'قضايا متجددة بلا حدود · تُحفظ بيانات التقدّم والنجوم تلقائياً محلياً، مع مزامنة سحابية اختيارية عبر Google.'}
          </span>
          <span aria-hidden="true" className="text-[#38BDF8]/40">·</span>
          <a
            href="/privacy.html"
            className="text-[#C2CCEE] underline decoration-[#38BDF8]/40 underline-offset-4 transition-colors hover:text-[#C084FC]"
          >
            سياسة الخصوصية
          </a>
        </div>
      </footer>

      <OfflineIndicator />

      {/* Google Account Linking & Cloud Sync Modal */}
      {showAccountModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="google-account-modal-title"
        >
          <div className="w-full max-w-md rounded-xl border border-[#38BDF8]/40 bg-[#172c52] p-6 space-y-5">
            <div className="flex items-start justify-between gap-3 border-b border-[#38BDF8]/15 pb-4">
              <div className="flex items-center gap-2.5">
                <ShieldCheck className="h-5 w-5 text-[#C084FC]" />
                <h2
                  id="google-account-modal-title"
                  className="font-display text-2xl font-bold text-[#F0F4FF]"
                >
                  {authUser ? 'حساب Google المرتبط' : 'ربط حساب Google'}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowAccountModal(false)}
                aria-label="إغلاق النافذة"
                className="text-[#A4B1DC] hover:text-[#F0F4FF] p-1 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {authUser ? (
              <div className="space-y-4">
                <div className="flex items-center gap-3 rounded-lg border border-[#67D4AC]/35 bg-[#14201B] p-3.5">
                  {authUser.photoURL ? (
                    <img
                      src={authUser.photoURL}
                      alt={authUser.displayName ?? 'صورة الحساب'}
                      referrerPolicy="no-referrer"
                      className="h-12 w-12 rounded-full border border-[#67D4AC]/50 object-cover shrink-0"
                    />
                  ) : (
                    <div className="h-12 w-12 rounded-full border border-[#67D4AC]/50 bg-[#1D2E27] flex items-center justify-center shrink-0">
                      <CheckCircle2 className="h-6 w-6 text-[#67D4AC]" />
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold text-[#F0F4FF] truncate">
                      {authUser.displayName || 'القاضي'}
                    </p>
                    {authUser.email && (
                      <p className="text-xs text-[#9DBEB0] truncate" dir="ltr">
                        {authUser.email}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between rounded-lg border border-[#38BDF8]/20 bg-[#1E335F] px-4 py-3 text-xs">
                  <span className="text-[#C2CCEE]">النجوم المتزامنة في السحابة</span>
                  <span className="inline-flex items-center gap-1.5 font-mono text-sm font-bold text-[#C084FC] tabular-nums">
                    <Star className="h-4 w-4 fill-[#38BDF8] text-[#38BDF8]" />
                    {profile.stars}
                  </span>
                </div>

                <p className="text-xs leading-relaxed text-[#A8BFE5]">
                  {isSyncing
                    ? 'جارٍ تحديث بياناتك مع السحابة الآن...'
                    : 'يتم حفظ النجوم، نقاط الخبرة، السمعة، وسجل الأحكام تلقائياً في حسابك السحابي الخاص.'}
                </p>

                {authError && (
                  <p className="rounded-lg border border-[#C43F40]/45 bg-[#2A1717] px-3 py-2 text-xs leading-relaxed text-[#F5B7B7]">
                    {authError}
                  </p>
                )}

                <div className="flex items-center justify-between gap-3 pt-2">
                  <button
                    type="button"
                    onClick={handleSignOutGoogle}
                    disabled={isSyncing}
                    className="inline-flex items-center gap-2 rounded-lg border border-[#9E2A2B]/45 px-4 py-2.5 text-xs font-bold text-[#EC7B7C] hover:bg-[#2B1717] disabled:opacity-50 transition-colors cursor-pointer"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    <span>تسجيل الخروج</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowAccountModal(false)}
                    className="rounded-lg bg-[#38BDF8] px-5 py-2.5 text-xs font-bold text-[#0D1D35] hover:bg-[#7DD3FC] transition-colors cursor-pointer"
                  >
                    متابعة اللعب
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="space-y-2.5 text-sm leading-relaxed text-[#C2CCEE]">
                  <p>
                    سجّل دخولك بحساب Google لحفظ تقدّمك الحالي ومزامنة النجوم (+10 لكل قضية صحيحة)، ومستوى القاضي، وسمعته، وسجل الأحكام عبر جميع أجهزتك.
                  </p>
                  <p className="text-xs text-[#A8BFE5]">
                    لن نفقد أي تقدّم محلي — عند الربط الأول تُدمج بياناتك الحالية وتُرفع بأمان إلى حسابك السحابي الخاص.
                  </p>
                </div>

                {authError && (
                  <p className="rounded-lg border border-[#C43F40]/45 bg-[#2A1717] px-3 py-2 text-xs leading-relaxed text-[#F5B7B7]">
                    {authError}
                  </p>
                )}

                <div className="flex items-center justify-end gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowAccountModal(false)}
                    className="rounded-lg border border-[#38BDF8]/25 px-4 py-2.5 text-xs font-bold text-[#C2CCEE] hover:bg-[#2c2e6b] transition-colors cursor-pointer"
                  >
                    لاحقاً
                  </button>
                  <button
                    type="button"
                    onClick={handleSignInGoogle}
                    disabled={!authReady || isSyncing}
                    className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#38BDF8] px-5 py-2.5 text-xs font-bold text-[#0D1D35] hover:bg-[#7DD3FC] disabled:opacity-60 transition-colors cursor-pointer"
                  >
                    {isSyncing ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        <span>جارٍ الربط...</span>
                      </>
                    ) : (
                      <span>تسجيل الدخول بحساب Google</span>
                    )}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {availableUpdate && (availableUpdate.forceUpdate || !updateDismissed) && (
        <UpdateModal
          updateInfo={availableUpdate}
          onDismiss={() => setUpdateDismissed(true)}
        />
      )}
    </div>
  );
}
