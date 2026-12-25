export type GameView =
  | 'HOME'
  | 'CASES'
  | 'INVESTIGATION'
  | 'COURTROOM'
  | 'VERDICT_REPORT'
  | 'ARCHIVE'
  | 'PROFILE';

export type CaseDifficultyLabel =
  | 'مبتدئ'
  | 'مبتدئ متقدم'
  | 'متوسط'
  | 'متقدم'
  | 'خبير'
  | 'قاضي القضاة'
  | 'أسطورة العدالة';

export type EvidenceCategory =
  | 'تقرير جنائي'
  | 'سجل رسمي'
  | 'أداة مادية'
  | 'مراسلة'
  | 'شهادة طبية'
  | 'تسجيل أمني';

export type EvidenceTag = 'untagged' | 'decisive' | 'suspicious' | 'dismissed';

export type NoteCategory = 'دليل' | 'شاهد' | 'زمن' | 'استنتاج';

export interface JudgeNoteEntry {
  id: string;
  category: NoteCategory;
  text: string;
  sourceLabel?: string;
  createdAt: string;
}

export interface CrimeSceneHotspot {
  evidenceId: string;
  zoneLabel: string;
  /** Percentage coordinates inside the interactive crime scene viewport */
  xPercent: number;
  yPercent: number;
  hint: string;
}

export interface InterrogationQuestion {
  id: string;
  topic: string;
  question: string;
  answer: string;
  observation: string;
}

export interface EvidenceItem {
  id: string;
  code: string;
  title: string;
  category: EvidenceCategory;
  locationFound: string;
  timestamp: string;
  summary: string;
  /** Revealed only after running deep forensic inspection */
  deepInspectionNote: string;
  /** True if the clue is designed to distract hasty judges */
  isRedHerring?: boolean;
  /** Short takeaway shown once deep-inspected */
  keyInsight: string;
}

export interface WitnessStatement {
  id: string;
  text: string;
  timeMentioned: string;
  /** Evidence ID that directly exposes a lie/contradiction in this statement */
  contradictedByEvidenceId?: string;
  /** Whether deep inspection of that evidence is required before exposing the lie */
  requiresDeepInspection?: boolean;
  /** Dramatic confession or clarified truth revealed upon confrontation */
  contradictionReveal?: string;
  /** Fact unlocked in the judge's dossier */
  unlockedFactTitle?: string;
  /** Helpful non-spoilery reason when confronted with wrong evidence */
  wrongEvidenceHint?: string;
}

export interface Witness {
  id: string;
  name: string;
  role: string;
  credibilityLabel: 'مرتفعة' | 'متوسطة' | 'مشبوهة';
  demeanorNote: string;
  statements: WitnessStatement[];
}

export interface Suspect {
  id: string;
  name: string;
  role: string;
  age: number;
  motiveSummary: string;
  alibiSummary: string;
  isPrimaryDefendant: boolean;
  /** Defense plea shown in the courtroom */
  courtroomStatement: string;
}

export interface TimelineEvent {
  time: string;
  event: string;
  source: string;
  isDisputed?: boolean;
}

export interface CaseSolution {
  verdictType: 'convict_suspect' | 'acquit_all';
  guiltySuspectId?: string;
  truthTitle: string;
  truthExplanation: string;
  decisiveEvidenceIds: string[];
  totalContradictions: number;
  judicialLesson: string;
}

export interface LegalCase {
  id: string;
  caseNumber: string;
  title: string;
  subtitle: string;
  courtDivision: string;
  dateLabel: string;
  location: string;
  charge: string;
  caseCategory?: string;
  requiredLevel: number;
  difficultyScore: 1 | 2 | 3 | 4 | 5;
  difficultyLabel: CaseDifficultyLabel;
  maxDeepInspections: number;
  maxMistakes: number;
  wrongfulConvictionPenalty: number;
  wrongfulAcquittalPenalty: number;
  reputationGainOnCorrect: number;
  baseXpReward: number;
  coverImage?: string;
  briefing: string;
  prosecutionClaim: string;
  defenseClaim: string;
  suspects: Suspect[];
  evidence: EvidenceItem[];
  witnesses: Witness[];
  timeline: TimelineEvent[];
  solution: CaseSolution;
  isGenerated?: boolean;
  sceneTitle?: string;
  sceneDescription?: string;
  sceneHotspots?: CrimeSceneHotspot[];
  witnessQuestions?: Record<string, InterrogationQuestion[]>;
}

export interface VerdictRecord {
  id: string;
  caseId: string;
  caseNumber: string;
  caseTitle: string;
  difficultyScore: number;
  difficultyLabel: CaseDifficultyLabel;
  timestamp: string;
  chosenVerdictType: 'convict_suspect' | 'acquit_all';
  chosenSuspectId?: string;
  chosenSuspectName?: string;
  actualOutcomeLabel: string;
  isCorrect: boolean;
  rulingQuality:
    | 'حكم عادل وموثّق'
    | 'حكم صائب لكن تنقصه أدلة'
    | 'إدانة بريء (خطأ جسيم)'
    | 'إدانة المشتبه الخطأ'
    | 'تبرئة مذنب (خطأ قضائي)';
  reputationBefore: number;
  reputationAfter: number;
  reputationDelta: number;
  xpEarned: number;
  starsEarned: number;
  contradictionsFound: number;
  totalContradictions: number;
  evidenceInspected: number;
  decisiveEvidenceChecked: number;
  totalDecisiveEvidence: number;
  hastyPenaltyApplied: boolean;
  courtroomMistakes: number;
  mistakePenaltyApplied: number;
  truthExplanation: string;
  judicialLesson: string;
  isSuspendedAfterVerdict: boolean;
}

export interface JudgeProfile {
  displayName: string;
  reputation: number;
  xp: number;
  stars: number;
  level: number;
  rankTitle: string;
  totalCasesRuled: number;
  correctRulings: number;
  wrongRulings: number;
  currentStreak: number;
  bestStreak: number;
  solvedCaseIds: string[];
  masteredCaseIds: string[];
  reputationHistory: number[];
  verdictHistory: VerdictRecord[];
  isSuspended: boolean;
  soundEnabled: boolean;
  lastUpdatedAt: string;
}

export interface ActiveCaseProgress {
  caseId: string;
  /** Evidence IDs physically collected from the crime scene */
  collectedEvidenceIds: string[];
  /** Evidence IDs deep-inspected in the lab */
  inspectedEvidenceIds: string[];
  /** Player classification tags for collected evidence */
  evidenceTags: Record<string, EvidenceTag>;
  /** Witness statements whose contradictions were proven */
  exposedStatementIds: string[];
  /** Interrogation question IDs already asked */
  askedQuestionIds: string[];
  /** Unlocked verified facts from confrontations */
  unlockedFacts: { id: string; title: string; detail: string; witnessName: string }[];
  /** Categorized judge notes saved for court preparation */
  structuredNotes: JudgeNoteEntry[];
  /** Suspect or 'acquit_all' selected as current working hypothesis */
  hypothesisChoice?: string;
  mistakeCount: number;
  notes: string;
  openedAt: string;
}

export interface JudicialRankInfo {
  level: number;
  title: string;
  minXp: number;
  nextLevelXp: number | null;
}

export interface ReputationTierInfo {
  label: string;
  shortDesc: string;
  tone: 'emerald' | 'brass' | 'amber' | 'crimson';
  canTakeCases: boolean;
}
