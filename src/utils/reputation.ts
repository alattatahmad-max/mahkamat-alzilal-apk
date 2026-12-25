import {
  ActiveCaseProgress,
  JudgeProfile,
  JudicialRankInfo,
  LegalCase,
  ReputationTierInfo,
  VerdictRecord,
} from '../types/game';

export const STARS_PER_CORRECT_CASE = 10;
export const MAX_LEVEL = 100;

export interface RankTierDefinition {
  minLevel: number;
  maxLevel: number;
  title: string;
}

const RANK_TIERS: RankTierDefinition[] = [
  { minLevel: 1, maxLevel: 1, title: 'قاضٍ متدرّب' },
  { minLevel: 2, maxLevel: 2, title: 'قاضي جزئيات' },
  { minLevel: 3, maxLevel: 3, title: 'قاضي جنايات' },
  { minLevel: 4, maxLevel: 4, title: 'مستشار تحقيق' },
  { minLevel: 5, maxLevel: 5, title: 'رئيس دائرة' },
  { minLevel: 6, maxLevel: 6, title: 'قاضي القضاة' },
  { minLevel: 7, maxLevel: 10, title: 'عميد العدالة' },
  { minLevel: 11, maxLevel: 20, title: 'مستشار المحكمة العليا' },
  { minLevel: 21, maxLevel: 30, title: 'رئيس هيئة الجنايات' },
  { minLevel: 31, maxLevel: 40, title: 'حارس الميزان' },
  { minLevel: 41, maxLevel: 50, title: 'فقيه البراهين' },
  { minLevel: 51, maxLevel: 60, title: 'رئيس مجلس القضاء' },
  { minLevel: 61, maxLevel: 70, title: 'سيد المنصة' },
  { minLevel: 71, maxLevel: 80, title: 'كبير المستشارين' },
  { minLevel: 81, maxLevel: 90, title: 'حكيم العدالة' },
  { minLevel: 91, maxLevel: 99, title: 'رمز القضاء الأعلى' },
  { minLevel: 100, maxLevel: 100, title: 'أسطورة العدالة المطلقة' },
];

const BASE_MIN_XP = [0, 150, 340, 590, 900, 1280, 1780];

function getRankTitleForLevel(level: number): string {
  const tier = RANK_TIERS.find((t) => level >= t.minLevel && level <= t.maxLevel);
  return tier ? tier.title : RANK_TIERS[RANK_TIERS.length - 1].title;
}

function buildJudicialRanks(): JudicialRankInfo[] {
  const ranks: JudicialRankInfo[] = [];
  let currentXp = 0;

  for (let level = 1; level <= MAX_LEVEL; level++) {
    if (level <= BASE_MIN_XP.length) {
      currentXp = BASE_MIN_XP[level - 1];
    } else {
      // Smoothly escalating step so level 100 sits safely under Firestore's 10,000,000 XP cap
      currentXp += 500 + (level - 7) * 28;
    }

    let nextLevelXp: number | null = null;
    if (level < MAX_LEVEL) {
      if (level < BASE_MIN_XP.length) {
        nextLevelXp = BASE_MIN_XP[level];
      } else {
        nextLevelXp = currentXp + 500 + (level + 1 - 7) * 28;
      }
    }

    ranks.push({
      level,
      title: getRankTitleForLevel(level),
      minXp: currentXp,
      nextLevelXp,
    });
  }

  return ranks;
}

export const JUDICIAL_RANKS: JudicialRankInfo[] = buildJudicialRanks();

export interface JudicialRankMilestone {
  minLevel: number;
  maxLevel: number;
  label: string;
  title: string;
  minXp: number;
}

export const JUDICIAL_RANK_MILESTONES: JudicialRankMilestone[] = RANK_TIERS.map((tier) => ({
  minLevel: tier.minLevel,
  maxLevel: tier.maxLevel,
  label: tier.minLevel === tier.maxLevel ? `${tier.minLevel}` : `${tier.minLevel}–${tier.maxLevel}`,
  title: tier.title,
  minXp: JUDICIAL_RANKS[tier.minLevel - 1]?.minXp ?? 0,
}));

export function getRankForXp(xp: number): JudicialRankInfo {
  let current = JUDICIAL_RANKS[0];
  for (const rank of JUDICIAL_RANKS) {
    if (xp >= rank.minXp) {
      current = rank;
    } else {
      break;
    }
  }
  return current;
}

export function getLevelProgressPercent(xp: number): {
  currentRank: JudicialRankInfo;
  percent: number;
  xpIntoLevel: number;
  xpNeeded: number;
} {
  const currentRank = getRankForXp(xp);
  if (currentRank.nextLevelXp === null) {
    return {
      currentRank,
      percent: 100,
      xpIntoLevel: xp - currentRank.minXp,
      xpNeeded: 0,
    };
  }
  const span = currentRank.nextLevelXp - currentRank.minXp;
  const into = Math.max(0, xp - currentRank.minXp);
  return {
    currentRank,
    percent: Math.min(100, Math.round((into / span) * 100)),
    xpIntoLevel: into,
    xpNeeded: Math.max(0, currentRank.nextLevelXp - xp),
  };
}

export function getReputationTier(reputation: number): ReputationTierInfo {
  if (reputation <= 0) {
    return {
      label: 'إيقاف عن المنصة',
      shortDesc: 'فقد القاضي صلاحية النظر في القضايا بسبب تراكم الأحكام الخاطئة.',
      tone: 'crimson',
      canTakeCases: false,
    };
  }
  if (reputation >= 90) {
    return {
      label: 'مقام رفيع',
      shortDesc: 'ثقة مطلقة من مجلس القضاء والرأي العام بنزاهة أحكامك.',
      tone: 'emerald',
      canTakeCases: true,
    };
  }
  if (reputation >= 70) {
    return {
      label: 'ثقة راسخة',
      shortDesc: 'سجل قضائي متزن يُعتد به في القضايا الحساسة.',
      tone: 'brass',
      canTakeCases: true,
    };
  }
  if (reputation >= 45) {
    return {
      label: 'تحت المراجعة',
      shortDesc: 'تُراقَب أحكامك بدقة بعد وقوع أخطاء قضائية ملحوظة.',
      tone: 'amber',
      canTakeCases: true,
    };
  }
  return {
    label: 'تحذير عزل',
    shortDesc: 'أي حكم خاطئ إضافي قد ينهي مسيرتك القضائية ويستوجب الاستئناف.',
    tone: 'crimson',
    canTakeCases: true,
  };
}

export interface VerdictEvaluationInput {
  legalCase: LegalCase;
  profile: JudgeProfile;
  progress: ActiveCaseProgress;
  chosenVerdictType: 'convict_suspect' | 'acquit_all';
  chosenSuspectId?: string;
}

export interface VerdictEvaluationResult {
  record: VerdictRecord;
  updatedProfile: JudgeProfile;
  leveledUp: boolean;
  previousLevel: number;
}

/**
 * Evaluates a judge's verdict rigorously:
 * - Wrongful conviction of an innocent defendant causes the heaviest reputation penalty.
 * - Convicting the wrong suspect in multi-suspect cases triggers full penalty + leaving culprit free.
 * - Wrongful acquittal of a guilty culprit triggers substantial reputation loss.
 * - Hasty judgments (too few decisive clues / no contradictions exposed) incur extra penalty on wrong rulings,
 *   or reduced XP & zero reputation boost on lucky correct rulings.
 */
export function evaluateVerdict({
  legalCase,
  profile,
  progress,
  chosenVerdictType,
  chosenSuspectId,
}: VerdictEvaluationInput): VerdictEvaluationResult {
  const { solution } = legalCase;
  const totalContradictions = solution.totalContradictions;
  const contradictionsFound = progress.exposedStatementIds.length;
  const evidenceInspected = progress.inspectedEvidenceIds.length;
  const totalDecisive = solution.decisiveEvidenceIds.length;
  const decisiveEvidenceChecked = solution.decisiveEvidenceIds.filter((id) =>
    progress.inspectedEvidenceIds.includes(id),
  ).length;

  const chosenSuspect = legalCase.suspects.find((s) => s.id === chosenSuspectId);
  const actualGuiltySuspect = legalCase.suspects.find(
    (s) => s.id === solution.guiltySuspectId,
  );

  const actualOutcomeLabel =
    solution.verdictType === 'acquit_all'
      ? 'براءة جميع المشتبه بهم'
      : `إدانة: ${actualGuiltySuspect?.name ?? 'الجاني الحقيقي'}`;

  let isCorrect = false;
  if (solution.verdictType === 'acquit_all' && chosenVerdictType === 'acquit_all') {
    isCorrect = true;
  } else if (
    solution.verdictType === 'convict_suspect' &&
    chosenVerdictType === 'convict_suspect' &&
    chosenSuspectId === solution.guiltySuspectId
  ) {
    isCorrect = true;
  }

  // Stricter proof requirement: expose all contradictions and inspect at least 75% of decisive clues
  const minimumEvidenceNeeded = Math.max(1, Math.ceil(totalDecisive * 0.75));
  const isWellFounded =
    contradictionsFound >= totalContradictions &&
    decisiveEvidenceChecked >= minimumEvidenceNeeded;
  const isHasty = !isWellFounded;

  // Every wrong objection in cross-examination costs 4 reputation points
  const mistakePenalty = progress.mistakeCount * 4;

  let reputationDelta = 0;
  let xpEarned = 0;
  const starsEarned = isCorrect ? STARS_PER_CORRECT_CASE : 0;
  let rulingQuality: VerdictRecord['rulingQuality'];
  let hastyPenaltyApplied = false;

  if (isCorrect) {
    if (isWellFounded) {
      rulingQuality = 'حكم عادل وموثّق';
      const bonusRep =
        contradictionsFound === totalContradictions && progress.mistakeCount === 0
          ? 2
          : 0;
      reputationDelta = legalCase.reputationGainOnCorrect + bonusRep - mistakePenalty;
      // Ensure a well-founded right verdict always feels rewarding
      reputationDelta = Math.max(2, reputationDelta);
      const streakBonus = Math.min(60, profile.currentStreak * 15);
      const contradictionBonus = contradictionsFound * 25;
      const flawlessBonus = progress.mistakeCount === 0 ? 30 : 0;
      xpEarned = legalCase.baseXpReward + streakBonus + contradictionBonus + flawlessBonus;
    } else {
      rulingQuality = 'حكم صائب لكن تنقصه أدلة';
      // Lucky guess without thorough proof incurs a -3 reputation penalty plus mistake penalties
      reputationDelta = -3 - mistakePenalty;
      xpEarned = Math.round(legalCase.baseXpReward * 0.45);
      hastyPenaltyApplied = true;
    }
  } else {
    // WRONG VERDICT — Reputation drops severely!
    if (solution.verdictType === 'acquit_all' && chosenVerdictType === 'convict_suspect') {
      rulingQuality = 'إدانة بريء (خطأ جسيم)';
      reputationDelta = -legalCase.wrongfulConvictionPenalty;
    } else if (
      solution.verdictType === 'convict_suspect' &&
      chosenVerdictType === 'convict_suspect'
    ) {
      rulingQuality = 'إدانة المشتبه الخطأ';
      // Wrong suspect convicted AND true culprit remains free
      reputationDelta = -(legalCase.wrongfulConvictionPenalty + 8);
    } else {
      rulingQuality = 'تبرئة مذنب (خطأ قضائي)';
      reputationDelta = -legalCase.wrongfulAcquittalPenalty;
    }

    if (isHasty) {
      reputationDelta -= 8;
      hastyPenaltyApplied = true;
    }
    if (mistakePenalty > 0) {
      reputationDelta -= mistakePenalty;
    }

    // Small learning XP for going through the trial, never full reward
    xpEarned = Math.max(10, Math.round(legalCase.baseXpReward * 0.1));
  }

  const reputationBefore = profile.reputation;
  const reputationAfter = Math.max(0, Math.min(100, reputationBefore + reputationDelta));
  const actualDelta = reputationAfter - reputationBefore;
  const isSuspendedAfterVerdict = reputationAfter <= 0;

  const previousLevel = profile.level;
  const newXp = profile.xp + xpEarned;
  const newRank = getRankForXp(newXp);

  // Only allow advancing level if not suspended
  const nextLevel = isSuspendedAfterVerdict ? previousLevel : newRank.level;
  const leveledUp = nextLevel > previousLevel;

  const record: VerdictRecord = {
    id: `v_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    caseId: legalCase.id,
    caseNumber: legalCase.caseNumber,
    caseTitle: legalCase.title,
    difficultyScore: legalCase.difficultyScore,
    difficultyLabel: legalCase.difficultyLabel,
    timestamp: new Date().toLocaleString('ar-EG', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }),
    chosenVerdictType,
    chosenSuspectId,
    chosenSuspectName:
      chosenVerdictType === 'acquit_all'
        ? 'براءة جميع المشتبه بهم'
        : chosenSuspect?.name ?? 'مشتبه غير محدد',
    actualOutcomeLabel,
    isCorrect,
    rulingQuality,
    reputationBefore,
    reputationAfter,
    reputationDelta: actualDelta,
    xpEarned,
    starsEarned,
    contradictionsFound,
    totalContradictions,
    evidenceInspected,
    decisiveEvidenceChecked,
    totalDecisiveEvidence: totalDecisive,
    hastyPenaltyApplied,
    courtroomMistakes: progress.mistakeCount,
    mistakePenaltyApplied: mistakePenalty,
    truthExplanation: solution.truthExplanation,
    judicialLesson: solution.judicialLesson,
    isSuspendedAfterVerdict,
  };

  const newStreak = isCorrect ? profile.currentStreak + 1 : 0;
  const solvedCaseIds = profile.solvedCaseIds.includes(legalCase.id)
    ? profile.solvedCaseIds
    : [...profile.solvedCaseIds, legalCase.id];
  const masteredCaseIds =
    isCorrect && !profile.masteredCaseIds.includes(legalCase.id)
      ? [...profile.masteredCaseIds, legalCase.id]
      : profile.masteredCaseIds;

  const updatedProfile: JudgeProfile = {
    ...profile,
    reputation: reputationAfter,
    xp: newXp,
    stars: (typeof profile.stars === 'number' && Number.isFinite(profile.stars) ? profile.stars : 0) + starsEarned,
    level: nextLevel,
    rankTitle: getRankForXp(newXp).title,
    totalCasesRuled: profile.totalCasesRuled + 1,
    correctRulings: profile.correctRulings + (isCorrect ? 1 : 0),
    wrongRulings: profile.wrongRulings + (isCorrect ? 0 : 1),
    currentStreak: newStreak,
    bestStreak: Math.max(profile.bestStreak, newStreak),
    solvedCaseIds,
    masteredCaseIds,
    reputationHistory: [...profile.reputationHistory, reputationAfter].slice(-20),
    verdictHistory: [record, ...profile.verdictHistory].slice(0, 30),
    isSuspended: isSuspendedAfterVerdict,
    lastUpdatedAt: new Date().toISOString(),
  };

  return {
    record,
    updatedProfile,
    leveledUp,
    previousLevel,
  };
}
