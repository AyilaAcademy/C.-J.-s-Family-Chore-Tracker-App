# Firestore Security Specification

## 1. Data Invariants
1. **Strict Multi-Family Isolation**: Every document under `/households/{householdId}/...` belongs strictly to that single family household and is accessible ONLY to verified users (`request.auth.token.email_verified == true`) who are members in `/households/{householdId}/members/{uid}`. Bootstrap admin access (`ashley70239@gmail.com`) is scoped strictly to `householdId == 'ayila-family-household'` and NEVER grants access to any other family's household.
2. **Self-Service Individual Families**: Any verified signed-in user may create their own private household ONLY at `householdId == 'house_' + request.auth.uid` with `ownerUid == request.auth.uid`, and create their own `parent` member record inside that household.
3. **Role-Safe Invites & Discovery**: `/inviteDirectory/{inviteEmail}` is single-document `get` ONLY (`allow list: if false`) readable ONLY by the matching verified email or the inviting household's parent. When an invited user creates their member doc in `/households/{householdId}/members/{uid}`, their `role` MUST match the exact role stored in `/households/{householdId}/invites/{email}`.
4. **Isolated PII & Routing**: Parent contact PII (`notificationEmail`, `notificationPhone`) and active `householdId` / `linkedProfileId` reside in `/users/{userId}/private/contact`, readable/writable ONLY by `request.auth.uid == userId`.
5. **Immutable Author Identity & Size Bounds**: `PhotoProof` and `HouseholdNotification` validate `submittedByUid == request.auth.uid` / `createdByUid == request.auth.uid` on creation and keep author identity immutable on update. All IDs match `^[a-zA-Z0-9_\-]+$` (<= 128 chars) and all strings/photos have explicit `.size()` bounds.
6. **Anti-Update-Gap**: Every `update` enforces `affectedKeys().hasOnly(...)` action allowlists plus full `isValid[Entity](incoming())`.

## 2. "Dirty Dozen" Adversarial Payloads (Must All Return PERMISSION_DENIED)
1. **Unauthenticated read**: `GET /households/ayila-family-household/profiles/profile_cj` with `auth: null` -> DENIED.
2. **Unverified email write**: `CREATE /households/house_uid123` with `email_verified: false` -> DENIED.
3. **Cross-family leak (New family reading Ashley's house)**: Verified user in `house_bob` reading `/households/ayila-family-household/profiles/profile_cj` -> DENIED.
4. **Cross-family leak (Ashley reading another family's house)**: Verified `ashley70239@gmail.com` reading `/households/house_bob/profiles/p1` -> DENIED (`isAyilaBootstrapAdmin` scoped strictly to `'ayila-family-household'`).
5. **Hijacking another UID's household creation**: User A creating `/households/house_userB` -> DENIED (`householdId == 'house_' + request.auth.uid`).
6. **Non-member self-join without invite**: Random signed-in user creating `/households/ayila-family-household/members/{theirUid}` without a matching invite doc -> DENIED.
7. **Privilege escalation on invite join**: Child invited with `role: 'child'` attempting to create `/members/{theirUid}` with `role: 'parent'` -> DENIED (`incoming().role == invite.role`).
8. **Invite directory scraping**: `LIST /inviteDirectory` -> DENIED (`allow list: if false`).
9. **Shadow / Ghost field injection**: Valid member creating a `PhotoProof` containing extra field `isAdminOverride: true` -> DENIED (`keys().hasOnly(...)`).
10. **Identity spoofing on PhotoProof**: Member A creating `PhotoProof` with `submittedByUid: "other_uid"` -> DENIED (`submittedByUid == request.auth.uid`).
11. **Oversized image / Denial of Wallet**: Creating `PhotoProof` with `photoUrl` > 350,000 chars -> DENIED (`photoUrl.size() <= 350000`).
12. **PII cross-user leak**: Family member reading `/users/{otherUid}/private/contact` -> DENIED (`request.auth.uid == userId`).
13. **App visitor log snooping**: Non-owner verified user attempting `LIST /appVisitors` or `GET /appVisitors/{otherUid}` -> DENIED (`isAppOwner()` required for list and cross-user reads).
14. **App visitor identity spoofing**: Verified user attempting to create `/appVisitors/{otherUid}` or forging another user's `email` -> DENIED (`request.auth.uid == visitorId` and `incoming().email.lower() == request.auth.token.email.lower()`).
15. **Solo child privilege escalation**: Child in `house_<uid>` attempting to create a `parent` profile or mark chores `completed` without parent role -> DENIED (`profiles` create requires `role == 'child'`, `chores` completed requires `isHouseholdParent`).
