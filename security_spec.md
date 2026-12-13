# Firestore Security Specification — HHCA Website & Admin Console

## 1. Data Invariants
1. **Default Deny**: All unmatched paths deny read and write (`match /{document=**} { allow read, write: if false; }`).
2. **Tiered Staff Roles (`admin` vs `moderator`)**:
   - **Admin** (`iambrowil@gmail.com` or verified `/admins/{uid}` with `role == 'admin'`): full control over `site_config`, `sections`, `gallery`, `news`, `inquiries`, `admins`, and `access_requests`.
   - **Moderator** (verified `/admins/{uid}` with `role == 'moderator'`): permitted to create, update, and delete `gallery` and `news` entries only; denied from reading or modifying `inquiries`, `site_config`, `sections`, `admins`, and `access_requests`.
3. **PII Isolation on Inquiries**: `/inquiries/{inquiryId}` contains parent/student names, email, and phone numbers. Public visitors may only `create` a new inquiry with `status == 'new'`, `adminNotes == ''`, and `createdAt == request.time`. Only verified **admins** (never moderators) may `get`, `list`, `update`, or `delete` inquiries.
4. **Access Request Self-Registration Guard**: Signed-in users may create `/access_requests/{uid}` strictly for their own UID (`requestId == request.auth.uid`), with `email == request.auth.token.email`, `status == 'pending'`, and `reviewedBy == ''`. They cannot self-approve (`status: 'approved'`) or write directly to `/admins/{uid}`.
5. **Self-Profile Display Name Integrity**: Verified staff members may `get` their own `/admins/{uid}` record and update only `displayName`; they cannot change `role`, `email`, `addedBy`, or `createdAt`.
6. **Path ID & Payload Hardening**: Every single-doc operation validates `isValidId(id)` (`^[a-zA-Z0-9_\-]+$`, max 128 chars). Every string validates type, max length, and safe character patterns (`gaMeasurementId`, `cloudinaryCloudName`, `cloudinaryUploadPreset`); arrays validate `size() <= 12`.
7. **Built-In Visitor Analytics Isolation**: `/site_analytics/{dateKey}` requires `dateKey` (`YYYY-MM-DD`) matching `data.date`, restricts reads (`get`/`list`) to verified **admins** only, and restricts writes to monotonic `+0` / `+1` integer increments with `updatedAt == request.time`.
8. **Immutable 30-Day Activity Log**: `/activity_logs/{logId}` allows verified staff (`admin` or `moderator`) to `create` entries only with their own `actorUid == request.auth.uid`, `createdAt == request.time`, and `expiresAt` within 31 days; updates are forbidden (`false`), and reads/deletes (for 30-day pruning) are restricted to **admins** only.

## 2. The "Dirty Dozen" Adversarial Payloads
1. Unauthenticated write to `/site_config/main` -> `PERMISSION_DENIED`.
2. Moderator user attempting to read or list `/inquiries` (PII protection) -> `PERMISSION_DENIED`.
3. Moderator user attempting to update `/site_config/main` or `/sections/about` -> `PERMISSION_DENIED`.
4. Email spoofing attempt (`email == 'iambrowil@gmail.com'`, `email_verified == false`) updating `/news/post1` -> `PERMISSION_DENIED`.
5. Shadow field injection (`extraAdmin: true`) on `/gallery/item1` -> `PERMISSION_DENIED` (`hasOnly` rejection).
6. Self-promotion write directly to `/admins/{attackerUid}` -> `PERMISSION_DENIED`.
7. Moderator updating their own `/admins/{uid}` document to `role: 'admin'` -> `PERMISSION_DENIED` (`affectedKeys().hasOnly(['displayName'])`).
8. Access request created with `status: 'approved'` or spoofed `email` -> `PERMISSION_DENIED`.
9. Public inquiry creation setting `status: "enrolled"` or non-empty `adminNotes` -> `PERMISSION_DENIED`.
10. Oversized ID poisoning (`300 chars`) or invalid GA4/Cloudinary pattern -> `PERMISSION_DENIED`.
11. Timestamp spoofing (`createdAt` backdated or changed on update) -> `PERMISSION_DENIED`.
12. Unbounded array injection (`items` with 25 items) in `/sections/custom1` -> `PERMISSION_DENIED`.
13. Public visitor trying to read `/site_analytics` or spike `visits: 5000` -> `PERMISSION_DENIED`.
14. Moderator attempting to read, update, or delete `/activity_logs` or spoof `actorUid` -> `PERMISSION_DENIED`.
