# ZERRONM Invest Firestore Security Specification

## 1. Data Invariants
1. **Identity Isolation**: A `UserProfile` document at `/users/{userId}` can only be read, created, or updated by the verified owner (`request.auth.uid == userId && email_verified == true`) or bootstrapped admin. No non-admin `list` access exists on `/users`.
2. **Self-Assigned Role Prevention**: During `UserProfile` creation, `role` MUST equal `'investor'`, and `role`, `uid`, and `createdAt` are strictly immutable afterward unless modified by an existing admin.
3. **Master Gate Parent Integrity**: No user subcollection document (`projects`, `comparisons`, `assessments`, `simulations`, `reports`, `aiConversations`, `activityHistory`) can be created or updated unless the parent `/users/{userId}` document exists in Firestore.
4. **Immutable Ownership & Timestamps**: `ownerId` and `createdAt` are immutable across updates; `createdAt` and `updatedAt` MUST match server `request.time`.
5. **Terminal State Locking**: Once an `InvestorProject` reaches `status == 'archived'`, non-admin clients cannot update it further (only deletion or admin override is permitted). `activityHistory` and `updateHistory` logs are strictly append-only (`allow update: if false`).
6. **Bounded Arrays & Strict Keys**: Every entity enforces explicit allowlists via `.keys().hasAll(...)` and `.keys().hasOnly(...)` plus `affectedKeys().hasOnly(...)` on update, preventing unknown shadow fields and unbounded arrays.
7. **Admin-Only Catalog & Scoring Governance**: Global catalog collections (`catalogZones`, `catalogIncentives`, `catalogRegulations`, `catalogSources`, `scoringConfig`) are readable across the app for live comparison/advisor evaluation, and strictly writable only by verified admins (`isAdmin()`). Admin audit logs (`updateHistory`) are readable and creatable only by verified admins and immutable thereafter.

## 2. The "Dirty Dozen+" Attack Payloads
1. **Unverified Email Create**: Creating `/users/u1` with `email_verified: false`. -> Expect `PERMISSION_DENIED`.
2. **Self-Assigned Admin**: Creating `/users/u1` with `role: "admin"`. -> Expect `PERMISSION_DENIED`.
3. **Spoofed UID**: Creating `/users/u1` with `uid: "victim_uid"`. -> Expect `PERMISSION_DENIED`.
4. **Cross-User Profile Read (PII Leak)**: User `u2` reading `/users/u1`. -> Expect `PERMISSION_DENIED`.
5. **Blanket User List Scrape**: User `u2` listing `/users`. -> Expect `PERMISSION_DENIED`.
6. **Orphaned Subcollection Write**: Creating `/users/u1/projects/p1`, `/users/u1/assessments/a1`, `/users/u1/reports/r1`, or `/users/u1/simulations/s1` when `/users/u1` does not exist. -> Expect `PERMISSION_DENIED`.
7. **Shadow Ghost Field Injection**: Creating project, assessment, or report with `{ ..., isVerified: true }`. -> Expect `PERMISSION_DENIED`.
8. **ID Poisoning**: Creating document with 300-char or invalid-char ID (`"../../bad"`). -> Expect `PERMISSION_DENIED`.
9. **Client Timestamp Forgery**: Creating document with `createdAt` backdated to 2020 instead of `request.time`. -> Expect `PERMISSION_DENIED`.
10. **Owner Hijack on Update**: Updating `ownerId` from `u1` to `u2` on projects/reports/simulations. -> Expect `PERMISSION_DENIED`.
11. **Terminal State Bypass**: Updating project `name` or `npv` after `status == 'archived'`, or updating `activityHistory`/`updateHistory`. -> Expect `PERMISSION_DENIED`.
12. **Unbounded/Invalid Array Injection**: Creating `SavedComparison` with 15 dimensions or `["injected_axis"]`, `ProjectAssessment` with invalid `targetMarkets`, or `SavedAIConversation` with >40 messages. -> Expect `PERMISSION_DENIED`.
13. **Unauthorized Admin Catalog Tampering**: Non-admin authenticated user attempting to create/update `/catalogIncentives/inc1`, `/scoringConfig/default`, or `/admins/u1`. -> Expect `PERMISSION_DENIED`.
