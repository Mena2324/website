# Firestore Security Specification

## 1. Data Invariants
- Every portfolio entry (`/entries/{entryId}`) and custom section (`/customSections/{sectionId}`) can only be created, updated, or deleted by the verified portfolio owner (`request.auth.token.email == 'menazaki012@gmail.com' && request.auth.token.email_verified == true`, or an explicit entry in `/admins/{uid}`).
- Every public visitor comment (`/entries/{entryId}/comments/{commentId}`) must belong to an existing parent entry (`exists(/databases/$(database)/documents/entries/$(entryId))`), must match `authorUid == request.auth.uid`, must require `request.auth.token.email_verified == true`, and cannot pre-populate `ownerReply`.
- Only the verified owner can update comments (`unread`, `ownerReply`, `updatedAt`) or delete comments; `authorUid` and `createdAt` remain immutable.
- Public configuration (`/portfolioConfig/public`) contains zero PII (`email` and `phone` are isolated in `/portfolioConfig/ownerPrivate`, readable and writable strictly by the verified owner).
- All IDs must match `^[a-zA-Z0-9_\-]+$` with length `<= 128`. All strings and arrays have strict upper size bounds. All `createdAt` / `updatedAt` timestamps must equal `request.time`.

## 2. Dirty Dozen Adversarial Payloads
1. Unauthenticated create on `/entries/evil` -> PERMISSION_DENIED.
2. Signed-in non-admin user updating `/entries/uni-rover` -> PERMISSION_DENIED.
3. Unverified email admin token spoofing `email == 'menazaki012@gmail.com'` with `email_verified: false` -> PERMISSION_DENIED.
4. Shadow field injection (`isAdmin: true`) on `/entries/{entryId}` or `/customSections/{sectionId}` -> PERMISSION_DENIED (`hasOnly` rejection).
5. Oversized ID poisoning (`> 128` chars or invalid `/` chars) on `/entries/{entryId}` -> PERMISSION_DENIED (`isValidId`).
6. Comment creation referencing non-existent parent `/entries/does-not-exist/comments/c1` -> PERMISSION_DENIED (`exists()` check).
7. Comment identity spoofing (`authorUid: 'someone-else'`) -> PERMISSION_DENIED.
8. Comment pre-forging `ownerReply` or `unread: false` on create -> PERMISSION_DENIED.
9. Non-admin updating someone else's comment or altering `authorUid`/`createdAt` -> PERMISSION_DENIED.
10. Unauthenticated or non-admin read of `/portfolioConfig/ownerPrivate` (PII isolation) -> PERMISSION_DENIED.
11. Unbounded array injection (`skills.size() > 50` or `galleryImages.size() > 20`) -> PERMISSION_DENIED.
12. Client-forged `createdAt` or `updatedAt` timestamp not equal to `request.time` -> PERMISSION_DENIED.
