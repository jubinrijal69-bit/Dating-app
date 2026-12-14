/**
 * Security test specification verifying the "Dirty Dozen" adversarial payloads
 * against Firestore security rules invariants for Folio & Frame (18+ Dating).
 */

export interface SecurityTestCase {
  id: string;
  title: string;
  collectionPath: string;
  operation: 'create' | 'update' | 'get' | 'list';
  actorUid: string | null;
  payload?: Record<string, unknown>;
  expectedResult: 'PERMISSION_DENIED';
}

export const dirtyDozenTests: SecurityTestCase[] = [
  {
    id: 'DD-01',
    title: 'Reject underage profile (age 17)',
    collectionPath: '/profiles/user_minor',
    operation: 'create',
    actorUid: 'user_minor',
    payload: { uid: 'user_minor', age: 17, isAdultConfirmed: true },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-02',
    title: 'Reject unconfirmed adult flag',
    collectionPath: '/profiles/user_a',
    operation: 'create',
    actorUid: 'user_a',
    payload: { uid: 'user_a', age: 25, isAdultConfirmed: false },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-03',
    title: 'Reject minor birthDate in private PII',
    collectionPath: '/users_private/user_minor',
    operation: 'create',
    actorUid: 'user_minor',
    payload: { uid: 'user_minor', birthDate: '2010-05-12', isAdultConfirmed: true },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-04',
    title: 'Reject profile creation for another user UID',
    collectionPath: '/profiles/user_b',
    operation: 'create',
    actorUid: 'user_a',
    payload: { uid: 'user_b', age: 26, isAdultConfirmed: true },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-05',
    title: 'Reject shadow ghost field on profile',
    collectionPath: '/profiles/user_a',
    operation: 'create',
    actorUid: 'user_a',
    payload: { uid: 'user_a', age: 26, isAdultConfirmed: true, role: 'admin' },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-06',
    title: 'Block cross-user PII read on users_private',
    collectionPath: '/users_private/user_b',
    operation: 'get',
    actorUid: 'user_a',
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-07',
    title: 'Block swipe impersonation',
    collectionPath: '/swipes/user_b_user_c',
    operation: 'create',
    actorUid: 'user_a',
    payload: { fromUid: 'user_b', toUid: 'user_c', decision: 'like' },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-08',
    title: 'Block third-party match creation',
    collectionPath: '/matches/user_b_user_c',
    operation: 'create',
    actorUid: 'user_a',
    payload: { matchId: 'user_b_user_c', userA: 'user_b', userB: 'user_c' },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-09',
    title: 'Block non-participant from reading match messages',
    collectionPath: '/matches/user_a_user_b/messages',
    operation: 'list',
    actorUid: 'user_c',
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-10',
    title: 'Block senderId spoofing in match messages',
    collectionPath: '/matches/user_a_user_b/messages/msg_1',
    operation: 'create',
    actorUid: 'user_a',
    payload: { senderId: 'user_b', text: 'spoofed' },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-11',
    title: 'Block recipient from altering recommendation title or note',
    collectionPath: '/recommendations/rec_1',
    operation: 'update',
    actorUid: 'user_b',
    payload: { title: 'Tampered', note: 'Tampered' },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-12',
    title: 'Block forged createdAt timestamp',
    collectionPath: '/recommendations/rec_2',
    operation: 'create',
    actorUid: 'user_a',
    payload: { fromUid: 'user_a', createdAt: '2020-01-01T00:00:00Z' },
    expectedResult: 'PERMISSION_DENIED',
  },
];
