import { ActiveCaseProgress, JudgeProfile, LegalCase } from '../types/game';
import { getRankForXp } from '../utils/reputation';

const PROFILE_KEY = 'mizan_judge_profile_v1';
const ACTIVE_PROGRESS_KEY = 'mizan_active_cases_v1';
const GENERATED_CASES_KEY = 'mizan_generated_cases_v1';
const CASE_SEQ_KEY = 'mizan_generated_seq_v1';

export function loadGeneratedCases(): LegalCase[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(GENERATED_CASES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as LegalCase[]) : [];
  } catch {
    return [];
  }
}

export function saveGeneratedCases(cases: LegalCase[]): void {
  if (typeof window === 'undefined') return;
  try {
    // Keep up to the 24 most recent generated cases locally (all past verdicts stay forever in profile.verdictHistory)
    window.localStorage.setItem(GENERATED_CASES_KEY, JSON.stringify(cases.slice(0, 24)));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadCaseSequence(): number {
  if (typeof window === 'undefined') return 1;
  try {
    const raw = window.localStorage.getItem(CASE_SEQ_KEY);
    const num = raw ? parseInt(raw, 10) : 1;
    return Number.isFinite(num) && num >= 1 ? num : 1;
  } catch {
    return 1;
  }
}

export function saveCaseSequence(seq: number): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(CASE_SEQ_KEY, String(Math.max(1, Math.floor(seq))));
  } catch {
    // Ignore
  }
}

export function createDefaultProfile(displayName = 'القاضي الجديد'): JudgeProfile {
  return {
    displayName,
    reputation: 100,
    xp: 0,
    stars: 0,
    level: 1,
    rankTitle: getRankForXp(0).title,
    totalCasesRuled: 0,
    correctRulings: 0,
    wrongRulings: 0,
    currentStreak: 0,
    bestStreak: 0,
    solvedCaseIds: [],
    masteredCaseIds: [],
    reputationHistory: [100],
    verdictHistory: [],
    isSuspended: false,
    soundEnabled: true,
    lastUpdatedAt: new Date().toISOString(),
  };
}

export function loadJudgeProfile(): JudgeProfile {
  if (typeof window === 'undefined') return createDefaultProfile();
  try {
    const raw = window.localStorage.getItem(PROFILE_KEY);
    if (!raw) return createDefaultProfile();
    const parsed = JSON.parse(raw) as Partial<JudgeProfile>;
    const defaults = createDefaultProfile();
    const xp = typeof parsed.xp === 'number' && Number.isFinite(parsed.xp) ? Math.max(0, parsed.xp) : 0;
    const rep =
      typeof parsed.reputation === 'number' && Number.isFinite(parsed.reputation)
        ? Math.max(0, Math.min(100, parsed.reputation))
        : 100;
    const correctRulings =
      typeof parsed.correctRulings === 'number' && Number.isFinite(parsed.correctRulings)
        ? Math.max(0, parsed.correctRulings)
        : 0;
    const stars =
      typeof parsed.stars === 'number' && Number.isFinite(parsed.stars)
        ? Math.max(0, Math.floor(parsed.stars))
        : correctRulings * 10;
    const rank = getRankForXp(xp);
    return {
      ...defaults,
      ...parsed,
      xp,
      stars,
      reputation: rep,
      level: typeof parsed.level === 'number' ? Math.max(1, parsed.level) : rank.level,
      rankTitle: rank.title,
      solvedCaseIds: Array.isArray(parsed.solvedCaseIds) ? parsed.solvedCaseIds : [],
      masteredCaseIds: Array.isArray(parsed.masteredCaseIds) ? parsed.masteredCaseIds : [],
      reputationHistory:
        Array.isArray(parsed.reputationHistory) && parsed.reputationHistory.length > 0
          ? parsed.reputationHistory
          : [rep],
      verdictHistory: Array.isArray(parsed.verdictHistory) ? parsed.verdictHistory : [],
      isSuspended: rep <= 0 || Boolean(parsed.isSuspended),
    };
  } catch {
    return createDefaultProfile();
  }
}

export function saveJudgeProfile(profile: JudgeProfile): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

function normalizeProgress(caseId: string, raw?: Partial<ActiveCaseProgress>): ActiveCaseProgress {
  const inspected = Array.isArray(raw?.inspectedEvidenceIds) ? raw.inspectedEvidenceIds : [];
  const collected = Array.isArray(raw?.collectedEvidenceIds)
    ? raw.collectedEvidenceIds
    : [...inspected]; // Migrate older saves cleanly

  return {
    caseId,
    collectedEvidenceIds: collected,
    inspectedEvidenceIds: inspected,
    evidenceTags: raw?.evidenceTags && typeof raw.evidenceTags === 'object' ? raw.evidenceTags : {},
    exposedStatementIds: Array.isArray(raw?.exposedStatementIds) ? raw.exposedStatementIds : [],
    askedQuestionIds: Array.isArray(raw?.askedQuestionIds) ? raw.askedQuestionIds : [],
    unlockedFacts: Array.isArray(raw?.unlockedFacts) ? raw.unlockedFacts : [],
    structuredNotes: Array.isArray(raw?.structuredNotes) ? raw.structuredNotes : [],
    hypothesisChoice: typeof raw?.hypothesisChoice === 'string' ? raw.hypothesisChoice : undefined,
    mistakeCount: typeof raw?.mistakeCount === 'number' ? raw.mistakeCount : 0,
    notes: typeof raw?.notes === 'string' ? raw.notes : '',
    openedAt: typeof raw?.openedAt === 'string' ? raw.openedAt : new Date().toISOString(),
  };
}

export function loadAllCaseProgress(): Record<string, ActiveCaseProgress> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(ACTIVE_PROGRESS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, Partial<ActiveCaseProgress>>;
    const normalized: Record<string, ActiveCaseProgress> = {};
    for (const [id, entry] of Object.entries(parsed)) {
      normalized[id] = normalizeProgress(id, entry);
    }
    return normalized;
  } catch {
    return {};
  }
}

export function saveCaseProgress(caseId: string, progress: ActiveCaseProgress): void {
  if (typeof window === 'undefined') return;
  try {
    const all = loadAllCaseProgress();
    all[caseId] = progress;
    window.localStorage.setItem(ACTIVE_PROGRESS_KEY, JSON.stringify(all));
  } catch {
    // Ignore storage quota errors
  }
}

export function clearCaseProgress(caseId: string): void {
  if (typeof window === 'undefined') return;
  try {
    const all = loadAllCaseProgress();
    delete all[caseId];
    window.localStorage.setItem(ACTIVE_PROGRESS_KEY, JSON.stringify(all));
  } catch {
    // Ignore
  }
}

export function createEmptyCaseProgress(caseId: string): ActiveCaseProgress {
  return normalizeProgress(caseId);
}

export function appealReinstatement(profile: JudgeProfile): JudgeProfile {
  const restored: JudgeProfile = {
    ...profile,
    reputation: 60,
    isSuspended: false,
    currentStreak: 0,
    reputationHistory: [...profile.reputationHistory, 60].slice(-20),
    lastUpdatedAt: new Date().toISOString(),
  };
  saveJudgeProfile(restored);
  return restored;
}
