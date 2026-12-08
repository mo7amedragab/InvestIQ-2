# InvestIQ Firestore Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. **Identity Isolation**: A `UserProfile` document at `/users/{userId}` can only be read, created, or updated by the verified owner (`request.auth.uid == userId && email_verified == true`) or bootstrapped admin. No blanket `list` access exists on `/users`.
2. **Self-Assigned Role Prevention**: During `UserProfile` creation, `role` MUST equal `'investor'`, and `role`, `uid`, and `createdAt` are strictly immutable afterward unless modified by an existing admin.
3. **Master Gate Parent Integrity**: No `InvestorProject` (`/users/{userId}/projects/{projectId}`), `SavedComparison` (`/users/{userId}/comparisons/{comparisonId}`), or `ProjectAssessment` (`/users/{userId}/assessments/{assessmentId}`) can be created or updated unless the parent `/users/{userId}` document exists in Firestore.
4. **Immutable Ownership & Timestamps**: `ownerId` and `createdAt` are immutable across updates; `createdAt` and `updatedAt` MUST match server `request.time`.
5. **Terminal State Locking**: Once an `InvestorProject` reaches `status == 'archived'`, non-admin clients cannot update it further (only deletion or admin override is permitted).
6. **Bounded Arrays & Strict Keys**: `selectedDimensions` in `SavedComparison` is bounded to `1 <= size <= 10` and constrained by `.hasOnly(...)` against the 10 valid comparison dimension strings; `targetMarkets` in `ProjectAssessment` is bounded to `1 <= size <= 5` and constrained by `.hasOnly(...)`. Every entity rejects unknown shadow keys via `.keys().hasOnly(...)` and `affectedKeys().hasOnly(...)`.

## 2. The "Dirty Dozen" Attack Payloads
1. **Unverified Email Create**: Creating `/users/u1` with `email_verified: false`. -> Expect `PERMISSION_DENIED`.
2. **Self-Assigned Admin**: Creating `/users/u1` with `role: "admin"`. -> Expect `PERMISSION_DENIED`.
3. **Spoofed UID**: Creating `/users/u1` with `uid: "victim_uid"`. -> Expect `PERMISSION_DENIED`.
4. **Cross-User Profile Read (PII Leak)**: User `u2` reading `/users/u1`. -> Expect `PERMISSION_DENIED`.
5. **Blanket User List Scrape**: User `u2` listing `/users`. -> Expect `PERMISSION_DENIED`.
6. **Orphaned Subcollection Write**: Creating `/users/u1/projects/p1` or `/users/u1/assessments/a1` when `/users/u1` does not exist. -> Expect `PERMISSION_DENIED`.
7. **Shadow Ghost Field Injection**: Creating project or assessment with `{ ..., isVerified: true }`. -> Expect `PERMISSION_DENIED`.
8. **ID Poisoning**: Creating project/assessment with 300-char or invalid-char ID (`"../../bad"`). -> Expect `PERMISSION_DENIED`.
9. **Client Timestamp Forgery**: Creating project/assessment with `createdAt` backdated to 2020 instead of `request.time`. -> Expect `PERMISSION_DENIED`.
10. **Owner Hijack on Update**: Updating project `ownerId` from `u1` to `u2`. -> Expect `PERMISSION_DENIED`.
11. **Terminal State Bypass**: Updating project `name` or `npv` after `status == 'archived'`. -> Expect `PERMISSION_DENIED`.
12. **Unbounded/Invalid Array Injection**: Creating `SavedComparison` with 15 dimensions or `["injected_axis"]`, or `ProjectAssessment` with invalid `targetMarkets`. -> Expect `PERMISSION_DENIED`.

