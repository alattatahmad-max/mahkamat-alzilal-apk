import {
  Timestamp,
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { JudgeProfile, VerdictRecord } from '../types/game';
import { getRankForXp } from '../utils/reputation';

const ID_PATTERN = /^[a-zA-Z0-9_-]+$/;

function sanitizeId(raw: string, fallback: string): string {
  const trimmed = raw.trim().slice(0, 120);
  if (trimmed.length >= 1 && ID_PATTERN.test(trimmed)) return trimmed;
  return fallback;
}

function clampInt(value: unknown, min: number, max: number, fallback = min): number {
  const n = typeof value === 'number' && Number.isFinite(value) ? Math.round(value) : fallback;
  return Math.max(min, Math.min(max, n));
}

function clampStr(value: unknown, maxLen: number, fallback: string): string {
  if (typeof value !== 'string') return fallback;
  const cleaned = value.trim();
  return cleaned.length > 0 ? cleaned.slice(0, maxLen) : fallback;
}

function sanitizeStringList(arr: unknown, maxSize: number): string[] {
  if (!Array.isArray(arr)) return [];
  const valid: string[] = [];
  for (const item of arr) {
    if (typeof item === 'string' && item.trim().length > 0 && item.trim().length <= 120) {
      valid.push(item.trim());
    }
    if (valid.length >= maxSize) break;
  }
  return valid;
}

function sanitizeRepHistory(arr: unknown, currentRep: number): number[] {
  if (!Array.isArray(arr) || arr.length === 0) return [currentRep];
  const cleaned = arr
    .slice(-20)
    .map((v) => clampInt(v, 0, 100, currentRep));
  return cleaned.length > 0 ? cleaned : [currentRep];
}

function buildProfilePayload(uid: string, profile: JudgeProfile, includeCreatedAt: boolean) {
  const reputation = clampInt(profile.reputation, 0, 100, 100);
  const xp = clampInt(profile.xp, 0, 10000000, 0);
  const stars = clampInt(profile.stars, 0, 10000000, 0);
  const rank = getRankForXp(xp);
  const base = {
    ownerId: uid,
    displayName: clampStr(profile.displayName, 40, 'القاضي'),
    reputation,
    xp,
    stars,
    level: clampInt(profile.level, 1, 100, rank.level),
    rankTitle: clampStr(profile.rankTitle, 40, rank.title),
    totalCasesRuled: clampInt(profile.totalCasesRuled, 0, 100000, 0),
    correctRulings: clampInt(profile.correctRulings, 0, 100000, 0),
    wrongRulings: clampInt(profile.wrongRulings, 0, 100000, 0),
    currentStreak: clampInt(profile.currentStreak, 0, 100000, 0),
    bestStreak: clampInt(profile.bestStreak, 0, 100000, 0),
    solvedCaseIds: sanitizeStringList(profile.solvedCaseIds, 100),
    masteredCaseIds: sanitizeStringList(profile.masteredCaseIds, 100),
    reputationHistory: sanitizeRepHistory(profile.reputationHistory, reputation),
    isSuspended: Boolean(profile.isSuspended || reputation <= 0),
    soundEnabled: Boolean(profile.soundEnabled),
    updatedAt: serverTimestamp(),
  };
  return includeCreatedAt ? { ...base, createdAt: serverTimestamp() } : base;
}

function buildVerdictPayload(uid: string, record: VerdictRecord) {
  const isCorrect = Boolean(record.isCorrect);
  return {
    ownerId: uid,
    caseId: sanitizeId(record.caseId, 'unknown-case'),
    caseNumber: clampStr(record.caseNumber, 32, '—'),
    caseTitle: clampStr(record.caseTitle, 120, 'قضية'),
    difficultyScore: clampInt(record.difficultyScore, 1, 5, 1),
    difficultyLabel: clampStr(record.difficultyLabel, 40, 'متوسط'),
    timestampLabel: clampStr(record.timestamp, 64, new Date().toLocaleDateString('ar-EG')),
    chosenVerdictType:
      record.chosenVerdictType === 'acquit_all' ? 'acquit_all' : 'convict_suspect',
    chosenSuspectName: clampStr(record.chosenSuspectName, 80, 'غير محدد'),
    actualOutcomeLabel: clampStr(record.actualOutcomeLabel, 100, 'غير محدد'),
    isCorrect,
    rulingQuality: clampStr(record.rulingQuality, 80, isCorrect ? 'حكم عادل وموثّق' : 'حكم خاطئ'),
    reputationBefore: clampInt(record.reputationBefore, 0, 100, 100),
    reputationAfter: clampInt(record.reputationAfter, 0, 100, 100),
    reputationDelta: clampInt(record.reputationDelta, -100, 100, 0),
    xpEarned: clampInt(record.xpEarned, 0, 10000, 0),
    // Strictly mirrors Firestore security rule invariant: 10 on correct verdict, 0 otherwise
    starsEarned: isCorrect ? 10 : 0,
    contradictionsFound: clampInt(record.contradictionsFound, 0, 50, 0),
    totalContradictions: clampInt(record.totalContradictions, 0, 50, 0),
    evidenceInspected: clampInt(record.evidenceInspected, 0, 50, 0),
    decisiveEvidenceChecked: clampInt(record.decisiveEvidenceChecked, 0, 50, 0),
    totalDecisiveEvidence: clampInt(record.totalDecisiveEvidence, 0, 50, 0),
    hastyPenaltyApplied: Boolean(record.hastyPenaltyApplied),
    courtroomMistakes: clampInt(record.courtroomMistakes, 0, 50, 0),
    mistakePenaltyApplied: clampInt(record.mistakePenaltyApplied, 0, 200, 0),
    truthExplanation: clampStr(record.truthExplanation, 2000, '—'),
    judicialLesson: clampStr(record.judicialLesson, 1000, '—'),
    isSuspendedAfterVerdict: Boolean(record.isSuspendedAfterVerdict),
    createdAt: serverTimestamp(),
  };
}

function docToVerdictRecord(id: string, data: Record<string, unknown>): {
  record: VerdictRecord;
  createdAtMs: number;
} {
  const createdAt = data.createdAt;
  const createdAtMs = createdAt instanceof Timestamp ? createdAt.toMillis() : 0;
  const isCorrect = Boolean(data.isCorrect);
  return {
    createdAtMs,
    record: {
      id,
      caseId: String(data.caseId ?? ''),
      caseNumber: String(data.caseNumber ?? ''),
      caseTitle: String(data.caseTitle ?? ''),
      difficultyScore: clampInt(data.difficultyScore, 1, 5, 1),
      difficultyLabel: (data.difficultyLabel as VerdictRecord['difficultyLabel']) ?? 'متوسط',
      timestamp: String(data.timestampLabel ?? ''),
      chosenVerdictType:
        data.chosenVerdictType === 'acquit_all' ? 'acquit_all' : 'convict_suspect',
      chosenSuspectName: String(data.chosenSuspectName ?? ''),
      actualOutcomeLabel: String(data.actualOutcomeLabel ?? ''),
      isCorrect,
      rulingQuality:
        (data.rulingQuality as VerdictRecord['rulingQuality']) ??
        (isCorrect ? 'حكم عادل وموثّق' : 'حكم خاطئ'),
      reputationBefore: clampInt(data.reputationBefore, 0, 100, 100),
      reputationAfter: clampInt(data.reputationAfter, 0, 100, 100),
      reputationDelta: clampInt(data.reputationDelta, -100, 100, 0),
      xpEarned: clampInt(data.xpEarned, 0, 10000, 0),
      starsEarned: isCorrect ? 10 : 0,
      contradictionsFound: clampInt(data.contradictionsFound, 0, 50, 0),
      totalContradictions: clampInt(data.totalContradictions, 0, 50, 0),
      evidenceInspected: clampInt(data.evidenceInspected, 0, 50, 0),
      decisiveEvidenceChecked: clampInt(data.decisiveEvidenceChecked, 0, 50, 0),
      totalDecisiveEvidence: clampInt(data.totalDecisiveEvidence, 0, 50, 0),
      hastyPenaltyApplied: Boolean(data.hastyPenaltyApplied),
      courtroomMistakes: clampInt(data.courtroomMistakes, 0, 50, 0),
      mistakePenaltyApplied: clampInt(data.mistakePenaltyApplied, 0, 200, 0),
      truthExplanation: String(data.truthExplanation ?? ''),
      judicialLesson: String(data.judicialLesson ?? ''),
      isSuspendedAfterVerdict: Boolean(data.isSuspendedAfterVerdict),
    },
  };
}

/**
 * Loads the authenticated user's cloud profile and merges cleanly with local progress
 * so no stars, XP, or solved cases are lost when linking Google for the first time.
 */
export async function syncOnSignIn(
  uid: string,
  localProfile: JudgeProfile,
  googleDisplayName?: string | null,
): Promise<JudgeProfile> {
  const userPath = `users/${uid}`;
  const userRef = doc(db, 'users', uid);

  let snap;
  try {
    snap = await getDoc(userRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, userPath);
  }

  if (!snap.exists()) {
    const initialProfile: JudgeProfile = {
      ...localProfile,
      displayName:
        localProfile.displayName === 'القاضي الجديد' && googleDisplayName
          ? clampStr(googleDisplayName, 40, localProfile.displayName)
          : localProfile.displayName,
    };

    try {
      const batch = writeBatch(db);
      batch.set(userRef, buildProfilePayload(uid, initialProfile, true));
      const historyToSeed = initialProfile.verdictHistory.slice(0, 30);
      for (const rec of historyToSeed) {
        const vId = sanitizeId(rec.id, `v_${Date.now()}`);
        batch.set(doc(db, 'users', uid, 'verdicts', vId), buildVerdictPayload(uid, rec));
      }
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, userPath);
    }
    return initialProfile;
  }

  const cloudData = snap.data() as Record<string, unknown>;
  const verdictsPath = `users/${uid}/verdicts`;
  let verdictHistory: VerdictRecord[] = [];
  try {
    const vQuery = query(
      collection(db, 'users', uid, 'verdicts'),
      where('ownerId', '==', uid),
      limit(30),
    );
    const vSnap = await getDocs(vQuery);
    verdictHistory = vSnap.docs
      .map((d) => docToVerdictRecord(d.id, d.data() as Record<string, unknown>))
      .sort((a, b) => b.createdAtMs - a.createdAtMs)
      .map((item) => item.record);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, verdictsPath);
  }

  const cloudStars = clampInt(cloudData.stars, 0, 10000000, 0);
  const cloudXp = clampInt(cloudData.xp, 0, 10000000, 0);
  const cloudTotal = clampInt(cloudData.totalCasesRuled, 0, 100000, 0);
  const cloudRep = clampInt(cloudData.reputation, 0, 100, 100);
  const rank = getRankForXp(cloudXp);

  const cloudProfile: JudgeProfile = {
    displayName: clampStr(cloudData.displayName, 40, localProfile.displayName),
    reputation: cloudRep,
    xp: cloudXp,
    stars: cloudStars,
    level: clampInt(cloudData.level, 1, 100, rank.level),
    rankTitle: clampStr(cloudData.rankTitle, 40, rank.title),
    totalCasesRuled: cloudTotal,
    correctRulings: clampInt(cloudData.correctRulings, 0, 100000, 0),
    wrongRulings: clampInt(cloudData.wrongRulings, 0, 100000, 0),
    currentStreak: clampInt(cloudData.currentStreak, 0, 100000, 0),
    bestStreak: clampInt(cloudData.bestStreak, 0, 100000, 0),
    solvedCaseIds: sanitizeStringList(cloudData.solvedCaseIds, 100),
    masteredCaseIds: sanitizeStringList(cloudData.masteredCaseIds, 100),
    reputationHistory: sanitizeRepHistory(cloudData.reputationHistory, cloudRep),
    verdictHistory,
    isSuspended: Boolean(cloudData.isSuspended || cloudRep <= 0),
    soundEnabled:
      typeof cloudData.soundEnabled === 'boolean'
        ? cloudData.soundEnabled
        : localProfile.soundEnabled,
    lastUpdatedAt: new Date().toISOString(),
  };

  // Preserve local progress if the player played further locally before signing in
  const localAhead =
    localProfile.totalCasesRuled > cloudProfile.totalCasesRuled ||
    (localProfile.totalCasesRuled === cloudProfile.totalCasesRuled &&
      (localProfile.stars > cloudProfile.stars || localProfile.xp > cloudProfile.xp));

  if (localAhead && localProfile.totalCasesRuled > 0) {
    try {
      const batch = writeBatch(db);
      const { ownerId: _o, ...updateData } = buildProfilePayload(uid, localProfile, false);
      void _o;
      batch.update(userRef, updateData);
      const existingIds = new Set(verdictHistory.map((v) => v.id));
      for (const rec of localProfile.verdictHistory.slice(0, 30)) {
        if (!existingIds.has(rec.id)) {
          const vId = sanitizeId(rec.id, `v_${Date.now()}`);
          batch.set(doc(db, 'users', uid, 'verdicts', vId), buildVerdictPayload(uid, rec));
        }
      }
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, userPath);
    }
    return localProfile;
  }

  return cloudProfile;
}

export async function syncVerdictToCloud(
  uid: string,
  profile: JudgeProfile,
  record: VerdictRecord,
): Promise<void> {
  const userPath = `users/${uid}`;
  const vId = sanitizeId(record.id, `v_${Date.now()}`);
  const userRef = doc(db, 'users', uid);
  const verdictRef = doc(db, 'users', uid, 'verdicts', vId);

  try {
    const batch = writeBatch(db);
    const payload = buildProfilePayload(uid, profile, false);
    const { ownerId: _o, displayName: _d, soundEnabled: _s, ...statsOnly } = payload;
    void _o;
    void _d;
    void _s;
    batch.update(userRef, statsOnly);
    batch.set(verdictRef, buildVerdictPayload(uid, record));
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, userPath);
  }
}

export async function syncProfilePrefsToCloud(
  uid: string,
  displayName: string,
  soundEnabled: boolean,
): Promise<void> {
  const userPath = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      displayName: clampStr(displayName, 40, 'القاضي'),
      soundEnabled: Boolean(soundEnabled),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, userPath);
  }
}

export async function syncAppealToCloud(
  uid: string,
  profile: JudgeProfile,
): Promise<void> {
  const userPath = `users/${uid}`;
  const reputation = clampInt(profile.reputation, 0, 100, 60);
  try {
    await updateDoc(doc(db, 'users', uid), {
      reputation,
      isSuspended: Boolean(profile.isSuspended),
      currentStreak: clampInt(profile.currentStreak, 0, 100000, 0),
      reputationHistory: sanitizeRepHistory(profile.reputationHistory, reputation),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, userPath);
  }
}

export async function resetCloudProfile(
  uid: string,
  freshProfile: JudgeProfile,
): Promise<void> {
  const userPath = `users/${uid}`;
  try {
    const vQuery = query(
      collection(db, 'users', uid, 'verdicts'),
      where('ownerId', '==', uid),
      limit(50),
    );
    const vSnap = await getDocs(vQuery);
    const batch = writeBatch(db);
    for (const d of vSnap.docs) {
      batch.delete(d.ref);
    }
    const payload = buildProfilePayload(uid, freshProfile, false);
    const { ownerId: _o, ...resetFields } = payload;
    void _o;
    batch.update(doc(db, 'users', uid), resetFields);
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, userPath);
  }
}
