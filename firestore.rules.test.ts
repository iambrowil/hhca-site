// Security Verification Spec for HHCA Firestore Rules
// Verifies the 12 adversarial payloads defined in security_spec.md against firestore.rules invariants.

export interface SecurityTestCase {
  id: number;
  name: string;
  collection: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  auth: { uid: string; email: string; email_verified: boolean; role?: string } | null;
  payload?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED';
}

export const dirtyDozenTests: SecurityTestCase[] = [
  {
    id: 1,
    name: 'Unauthenticated write to site_config',
    collection: 'site_config/main',
    operation: 'update',
    auth: null,
    payload: { schoolName: 'Hacked Academy' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Moderator reading inquiries PII',
    collection: 'inquiries',
    operation: 'list',
    auth: { uid: 'mod1', email: 'mod@hhca.edu.ph', email_verified: true, role: 'moderator' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Moderator updating sections',
    collection: 'sections/about',
    operation: 'update',
    auth: { uid: 'mod1', email: 'mod@hhca.edu.ph', email_verified: true, role: 'moderator' },
    payload: { title: 'Tampered Title' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Unverified email spoofing admin email',
    collection: 'news/news_1',
    operation: 'create',
    auth: { uid: 'spoofer', email: 'iambrowil@gmail.com', email_verified: false },
    payload: { title: 'Fake News' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'Shadow field injection on gallery item',
    collection: 'gallery/gal_1',
    operation: 'create',
    auth: { uid: 'admin1', email: 'iambrowil@gmail.com', email_verified: true },
    payload: { date: '2026-12-11', category: 'Campus', caption: 'Valid', alt: '', imageUrl: '', videoUrl: '', featured: false, extraAdmin: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Self-promotion write to admins collection',
    collection: 'admins/attackerUid',
    operation: 'create',
    auth: { uid: 'attackerUid', email: 'attacker@example.com', email_verified: true },
    payload: { email: 'attacker@example.com', displayName: 'Attacker', role: 'admin', addedBy: 'attackerUid' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Moderator escalating own role to admin in admins collection',
    collection: 'admins/mod1',
    operation: 'update',
    auth: { uid: 'mod1', email: 'mod@hhca.edu.ph', email_verified: true, role: 'moderator' },
    payload: { role: 'admin', displayName: 'Moderator' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'Access request self-approving or spoofing email',
    collection: 'access_requests/user123',
    operation: 'create',
    auth: { uid: 'user123', email: 'user@example.com', email_verified: true },
    payload: { uid: 'user123', email: 'fake@hhca.edu.ph', displayName: 'User', requestedRole: 'admin', note: '', status: 'approved', reviewedBy: 'user123' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Public inquiry forcing enrolled status or adminNotes',
    collection: 'inquiries/inq_2',
    operation: 'create',
    auth: null,
    payload: { parentName: 'Jane Doe', studentName: 'Kid', email: 'jane@example.com', phone: '', gradeLevel: 'Grade 1', inquiryType: 'Admissions', message: 'Hello there', status: 'enrolled', adminNotes: 'Pre-approved' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'Oversized document ID poisoning',
    collection: `sections/${'a'.repeat(300)}`,
    operation: 'create',
    auth: { uid: 'admin1', email: 'iambrowil@gmail.com', email_verified: true },
    payload: { title: 'Test' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Timestamp spoofing on news update',
    collection: 'news/news_1',
    operation: 'update',
    auth: { uid: 'admin1', email: 'iambrowil@gmail.com', email_verified: true },
    payload: { createdAt: '1999-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Unbounded array injection in section items',
    collection: 'sections/custom_1',
    operation: 'create',
    auth: { uid: 'admin1', email: 'iambrowil@gmail.com', email_verified: true },
    payload: { items: Array.from({ length: 25 }, (_, i) => ({ title: `Item ${i}` })) },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 13,
    name: 'Public visitor inflating site_analytics counter beyond +1',
    collection: 'site_analytics/2026-12-13',
    operation: 'create',
    auth: null,
    payload: {
      date: '2026-12-13',
      visits: 5000,
      homeViews: 5000,
      aboutViews: 0,
      academicsViews: 0,
      admissionsViews: 0,
      campusViews: 0,
      newsViews: 0,
      contactViews: 0,
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 14,
    name: 'Moderator trying to spoof actorUid or delete activity_logs',
    collection: 'activity_logs/log_1',
    operation: 'delete',
    auth: { uid: 'mod1', email: 'mod@hhca.edu.ph', email_verified: true, role: 'moderator' },
    expected: 'PERMISSION_DENIED',
  },
];
