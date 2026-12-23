# Security Specification — Firestore Rules TDD

## 1. Data Invariants
1. **Strict Ownership & Zero PII Exposure:** A `/users/{userId}` document can ONLY be read, created, updated, or deleted by its verified Google-authenticated owner (`request.auth.uid == userId && request.auth.token.email_verified == true`). No email, phone, or address is stored in Firestore documents.
2. **Master Gate for Subcollections:** Every verdict record under `/users/{userId}/verdicts/{verdictId}` requires its parent `/users/{userId}` document to exist (via `exists()` on create, and `get()` on list/read checks or strict owner wildcard match) and belong to `request.auth.uid`.
3. **Immutable Ownership & Timestamps:** `ownerId` and `createdAt` can never change after creation; `createdAt` and `updatedAt` must strictly equal `request.time`.
4. **Bounded Values & Arrays:** `reputation` is always an integer in `0..100`, `starsEarned` is always `0` or `10` (strictly `10` when `isCorrect == true`, `0` when `isCorrect == false`), strings have strict `size()` limits, and arrays (`solvedCaseIds`, `masteredCaseIds`, `reputationHistory`) are capped at bounded limits (`<= 100`, `<= 100`, `<= 20`) with first-element type validation.
5. **Immutable Audit Records:** Verdict records under `/users/{userId}/verdicts/{verdictId}` cannot be updated (`allow update: if false`). Deletion is allowed only by the owner during an explicit profile reset.
6. **Zero Shadow Fields:** Every `create` verifies `keys().hasAll(...) && keys().hasOnly(...)`; every `update` uses action-based `incoming().diff(existing()).affectedKeys().hasOnly(...)`.

## 2. The "Dirty Dozen" Attack Payloads
1. **Unauthenticated profile write:** `create /users/uidA` with `request.auth == null` → DENY.
2. **Unverified email spoofing:** `create /users/uidA` with `email_verified: false` → DENY.
3. **Cross-user profile read:** `get /users/uidA` as `uidB` → DENY.
4. **Cross-user profile spoof on create:** `create /users/uidA` as `uidA` with `ownerId: "uidB"` → DENY.
5. **Shadow field injection on create:** `create /users/uidA` adding `isAdmin: true` → DENY.
6. **Shadow field injection on update:** `update /users/uidA` adding `role: "admin"` → DENY.
7. **Reputation poisoning:** `update /users/uidA` setting `reputation: 999` or `"high"` → DENY.
8. **Client-forged timestamp:** `create /users/uidA` with `createdAt: "2020-01-01T00:00:00Z"` instead of `request.time` → DENY.
9. **Immutable ownerId hijack on update:** `update /users/uidA` changing `ownerId` → DENY.
10. **Junk 1KB document ID poisoning:** `create /users/invalid$$$id` or `verdicts/a..b` → DENY.
11. **Star forging on wrong verdict:** `create /users/uidA/verdicts/v1` with `isCorrect: false, starsEarned: 10` or `starsEarned: 1000` → DENY.
12. **Verdict record tampering:** `update /users/uidA/verdicts/v1` changing `isCorrect` or `starsEarned` → DENY.
