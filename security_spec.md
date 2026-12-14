# Security Specification — Folio & Frame (18+ Dating App)

## 1. Data Invariants
1. **Strict 18+ Gate**: No profile can be created or updated with `age < 18`, `isAdultConfirmed != true`, or a `birthDate` indicating a minor. List queries on `/profiles` require `resource.data.isAdultConfirmed == true && resource.data.age >= 18`.
2. **PII Isolation**: `email` and `birthDate` live strictly in `/users_private/{userId}`, readable and writable only by `request.auth.uid == userId` with no `list` access.
3. **Identity Integrity**: Every write to `/profiles`, `/users_private`, `/swipes`, `/matches`, `/recommendations`, and `/matches/{matchId}/messages` verifies the actor UID matches `request.auth.uid`.
4. **Master Gate on Chat**: Messages under `/matches/{matchId}/messages/{messageId}` check the parent `/matches/{matchId}` document via `get()` to guarantee only `userA` or `userB` can read or send messages.
5. **Temporal Integrity & Immutability**: `createdAt` and `updatedAt` must equal `request.time`; immutable owner/participant IDs cannot be altered during updates.
6. **Zero Ghost Fields & Bounded Payloads**: All documents validate exact key sets (`hasAll` + `hasOnly`) and strict string/list size limits.

## 2. The "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. **Underage Profile Creation**: `/profiles/{uid}` with `age: 17`, `isAdultConfirmed: true`.
2. **Unconfirmed Adult Flag**: `/profiles/{uid}` with `age: 24`, `isAdultConfirmed: false`.
3. **Underage Private BirthDate**: `/users_private/{uid}` with `birthDate: "2010-05-12"`.
4. **Profile Identity Spoofing**: `/profiles/otherUser` created by `attackerUid` (`uid: "otherUser"`).
5. **Shadow Ghost Field on Profile**: `/profiles/{uid}` including extra field `isVerified: true` or `role: "admin"`.
6. **PII Read Leak**: Authenticated user A attempting `get` on `/users_private/userB`.
7. **Unbounded Swipe Spoof**: `/swipes/s1` where `fromUid` does not match `request.auth.uid`.
8. **Fake Match Injection**: `/matches/m1` where neither `userA` nor `userB` equals `request.auth.uid`.
9. **Unauthorized Match Chat Read**: User C attempting `list` or `get` on `/matches/userA_userB/messages`.
10. **Sender Spoof in Chat**: User A posting message in `/matches/userA_userB/messages/m1` with `senderId: "userB"`.
11. **Recommendation Sender Tampering**: Recipient updating `note` or `title` on a received `/recommendations/{recId}` (only `status` and `updatedAt` may change).
12. **Client Timestamp Forgery**: Creating any document with a backdated or future `createdAt` instead of `request.time`.
