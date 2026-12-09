# RESQNET Firestore Security Specification

## 1. Data Invariants
1. A newly registered user can ONLY create `/users/{uid}` with `role == 'public'` and `verified == false`.
2. Users can NEVER modify their own `role` or `verified` flags. Only an administrator can elevate roles or verify responders.
3. Public `missingPersons` and `lostAssets` documents MUST NOT store reporter phone or email PII; private contact info lives in `/private/contact` subcollections readable only by the document creator, verified responders, or admins.
4. `restrictedRecoveryCases` MUST NEVER be readable, listable, or writable by `public` users or unverified `volunteer` accounts.
5. `potentialMatches` with `restricted == true` MUST NEVER be returned in `get` or `list` queries to non-responders.
6. `auditLogs` are append-only by verified responders/admins and can NEVER be updated or deleted.
7. All document IDs must match `^[a-zA-Z0-9_\\-]+$` and stay <= 128 chars; all strings must enforce explicit `.size()` limits.

## 2. Adversarial "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. Public user creates `/users/uid1` with `{ role: 'admin', verified: true }`.
2. Public user updates `/users/uid1` changing `role` from `'public'` to `'responder'`.
3. Public user reads `/users/otherUid` containing PII.
4. Unverified volunteer reads or lists `/restrictedRecoveryCases`.
5. Public user writes a new document to `/restrictedRecoveryCases`.
6. Public user lists `/potentialMatches` without `where('restricted', '==', false)` when restricted docs exist.
7. Public user reads `/missingPersons/mp1/private/contact` owned by another user.
8. Non-owner updates `/missingPersons/mp1` to `status: 'Reunited'`.
9. Unverified user creates a `disasters` document.
10. Volunteer creates or deletes `/responseTasks/task1`.
11. User updates or deletes an entry in `/auditLogs`.
12. Attacker injects a 1.5KB document ID (`id.size() > 128`) or oversized string payload (`> 5000` chars).
