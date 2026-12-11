# Firestore Security Specification — HHCA Website & Admin Console

## 1. Data Invariants
1. **Default Deny**: All unmatched paths deny read and write (`match /{document=**} { allow read, write: if false; }`).
2. **Verified Admin Only Mutations**: `site_config`, `sections`, `gallery`, `news`, and `admins` can only be created, updated, or deleted by an authenticated, email-verified administrator (`iambrowil@gmail.com` or an existing UID in `/admins/{uid}`).
3. **PII Isolation on Inquiries**: `/inquiries/{inquiryId}` contains parent/student names, email, and phone numbers. Public visitors may only `create` a new inquiry with `status == 'new'`, `adminNotes == ''`, and `createdAt == request.time`. Only verified admins may `get`, `list`, `update`, or `delete` inquiries.
4. **Path ID & Payload Hardening**: Every single-doc operation validates `isValidId(id)` (`^[a-zA-Z0-9_\-]+$`, max 128 chars). Every string validates type and max length; arrays validate `size() <= 12`.
5. **Immutable Audit Fields**: `createdAt` is locked to `request.time` on create and must never change on update. `updatedAt` must equal `request.time` on create/update. `updatedBy` must equal `request.auth.uid`.
6. **Admin Privilege Escalation Guard**: Regular signed-in users cannot write to `/admins/{uid}` to promote themselves.

## 2. The "Dirty Dozen" Adversarial Payloads
1. Unauthenticated write to `/site_config/main` -> `PERMISSION_DENIED`.
2. Non-admin verified Google user updating `/sections/about` -> `PERMISSION_DENIED`.
3. Email spoofing attempt (`email == 'iambrowil@gmail.com'`, `email_verified == false`) updating `/news/post1` -> `PERMISSION_DENIED`.
4. Shadow field injection (`extraAdmin: true`) on `/gallery/item1` -> `PERMISSION_DENIED` (`hasOnly` rejection).
5. Self-promotion write to `/admins/{attackerUid}` -> `PERMISSION_DENIED`.
6. Unauthenticated `list` or `get` on `/inquiries` -> `PERMISSION_DENIED` (PII protection).
7. Non-admin signed-in `get` on `/inquiries/inq1` -> `PERMISSION_DENIED`.
8. Public inquiry creation setting `status: "enrolled"` or non-empty `adminNotes` -> `PERMISSION_DENIED`.
9. Oversized ID poisoning (`1.5KB` document ID) -> `PERMISSION_DENIED` (`isValidId`).
10. Unbounded array injection (`items` with 50 items) in `/sections/custom1` -> `PERMISSION_DENIED`.
11. Timestamp spoofing (`createdAt` backdated or changed on update) -> `PERMISSION_DENIED`.
12. Invalid date format (`"tomorrow"`) on `/news/post2` -> `PERMISSION_DENIED`.
