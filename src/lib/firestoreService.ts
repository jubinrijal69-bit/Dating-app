import {
  addDoc,
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  or,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import { filterVerifiedAdultProfiles } from './ageGate';
import type {
  ChatMessage,
  DatingProfile,
  MatchRecord,
  RecommendationItem,
  SwipeRecord,
} from '../types/dating';

function sanitizeStringArray(values: string[], maxItems: number, maxLen = 120): string[] {
  return values
    .map((v) => v.trim().slice(0, maxLen))
    .filter((v) => v.length > 0)
    .slice(0, maxItems);
}

export function buildDeterministicMatchId(uidA: string, uidB: string): string {
  const [first, second] = [uidA, uidB].sort();
  return `${first}__${second}`.slice(0, 260);
}

export async function fetchUserProfile(uid: string): Promise<DatingProfile | null> {
  const path = `profiles/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'profiles', uid));
    if (!snap.exists()) return null;
    const data = snap.data() as DatingProfile;
    return data.isAdultConfirmed && data.age >= 18 ? data : null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function fetchPrivateBirthDate(uid: string): Promise<string | null> {
  const path = `users_private/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'users_private', uid));
    if (!snap.exists()) return null;
    return (snap.data()?.birthDate as string) || null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveUserProfileAndPrivateInfo(params: {
  uid: string;
  email: string;
  birthDate: string;
  profile: Omit<DatingProfile, 'uid' | 'createdAt' | 'updatedAt'>;
  isNewProfile: boolean;
}): Promise<void> {
  const { uid, email, birthDate, profile, isNewProfile } = params;

  const cleanPrivatePayload = {
    uid,
    email: email.trim().slice(0, 160),
    birthDate: birthDate.trim().slice(0, 10),
    isAdultConfirmed: true,
    updatedAt: serverTimestamp(),
    ...(isNewProfile ? { createdAt: serverTimestamp() } : {}),
  };

  const cleanProfilePayload = {
    uid,
    displayName: profile.displayName.trim().slice(0, 60),
    age: Math.max(18, Math.min(120, Math.floor(profile.age))),
    city: profile.city.trim().slice(0, 80),
    gender: profile.gender,
    lookingFor: profile.lookingFor,
    bio: profile.bio.trim().slice(0, 400),
    photoUrl: profile.photoUrl.trim().slice(0, 500),
    favoriteBooks: sanitizeStringArray(profile.favoriteBooks, 10),
    bookGenres: sanitizeStringArray(profile.bookGenres, 8),
    favoriteMovies: sanitizeStringArray(profile.favoriteMovies, 10),
    movieGenres: sanitizeStringArray(profile.movieGenres, 8),
    dailyHabits: {
      sleepSchedule: profile.dailyHabits.sleepSchedule.trim().slice(0, 60),
      coffeeOrTea: profile.dailyHabits.coffeeOrTea.trim().slice(0, 60),
      weekendVibe: profile.dailyHabits.weekendVibe.trim().slice(0, 60),
      socialBattery: profile.dailyHabits.socialBattery.trim().slice(0, 60),
      cookingStyle: profile.dailyHabits.cookingStyle.trim().slice(0, 60),
      readingPace: profile.dailyHabits.readingPace.trim().slice(0, 60),
    },
    icebreakers: profile.icebreakers.slice(0, 6).map((ib) => ({
      questionId: ib.questionId.trim().slice(0, 64),
      question: ib.question.trim().slice(0, 200),
      answer: ib.answer.trim().slice(0, 300),
    })),
    isAdultConfirmed: true,
    updatedAt: serverTimestamp(),
    ...(isNewProfile ? { createdAt: serverTimestamp() } : {}),
  };

  try {
    if (isNewProfile) {
      await setDoc(doc(db, 'users_private', uid), cleanPrivatePayload);
    } else {
      const existingPriv = await getDoc(doc(db, 'users_private', uid));
      if (existingPriv.exists()) {
        await updateDoc(doc(db, 'users_private', uid), cleanPrivatePayload);
      } else {
        await setDoc(doc(db, 'users_private', uid), {
          ...cleanPrivatePayload,
          createdAt: serverTimestamp(),
        });
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users_private/${uid}`);
  }

  try {
    if (isNewProfile) {
      await setDoc(doc(db, 'profiles', uid), cleanProfilePayload);
    } else {
      await updateDoc(doc(db, 'profiles', uid), cleanProfilePayload);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `profiles/${uid}`);
  }
}

export async function fetchAdultCommunityProfiles(): Promise<DatingProfile[]> {
  const path = 'profiles';
  try {
    const q = query(
      collection(db, path),
      where('isAdultConfirmed', '==', true),
      where('age', '>=', 18),
      limit(40)
    );
    const snap = await getDocs(q);
    const profiles = snap.docs.map((d) => d.data() as DatingProfile);
    return filterVerifiedAdultProfiles(profiles);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchMySwipes(uid: string): Promise<SwipeRecord[]> {
  const path = 'swipes';
  try {
    const q = query(collection(db, path), where('fromUid', '==', uid), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as SwipeRecord) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchIncomingLikes(uid: string): Promise<SwipeRecord[]> {
  const path = 'swipes';
  try {
    const q = query(
      collection(db, path),
      where('toUid', '==', uid),
      limit(100)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as SwipeRecord) }))
      .filter((s) => s.decision === 'like');
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function recordSwipeAndMaybeMatch(params: {
  fromUid: string;
  toProfile: DatingProfile;
  decision: 'like' | 'pass';
  compatibilityScore: number;
  sharedHighlights: string[];
  incomingLikeFromCandidate: boolean;
}): Promise<{ matched: boolean; matchRecord?: MatchRecord }> {
  const {
    fromUid,
    toProfile,
    decision,
    compatibilityScore,
    sharedHighlights,
    incomingLikeFromCandidate,
  } = params;

  const swipeId = `${fromUid}__${toProfile.uid}`.slice(0, 260);
  try {
    await setDoc(doc(db, 'swipes', swipeId), {
      fromUid,
      toUid: toProfile.uid,
      decision,
      compatibilityScore: Math.max(0, Math.min(100, Math.round(compatibilityScore))),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `swipes/${swipeId}`);
  }

  // Curated adult profiles reciprocate likes when compatibility >= 55% or on mutual interest,
  // and real users match whenever the other person has already liked them.
  const shouldMatch =
    decision === 'like' &&
    (incomingLikeFromCandidate || (toProfile.isDemoProfile === true && compatibilityScore >= 45));

  if (!shouldMatch) {
    return { matched: false };
  }

  const [userA, userB] = [fromUid, toProfile.uid].sort();
  const matchId = buildDeterministicMatchId(userA, userB);
  const cleanHighlights = sanitizeStringArray(sharedHighlights, 12, 120);

  const matchPayload: MatchRecord = {
    matchId,
    userA,
    userB,
    compatibilityScore: Math.max(0, Math.min(100, Math.round(compatibilityScore))),
    sharedHighlights: cleanHighlights,
    createdAt: serverTimestamp(),
    lastMessageAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'matches', matchId), matchPayload);
    return { matched: true, matchRecord: matchPayload };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `matches/${matchId}`);
  }
}

export async function fetchUserMatches(uid: string): Promise<MatchRecord[]> {
  const path = 'matches';
  try {
    const q = query(
      collection(db, path),
      or(where('userA', '==', uid), where('userB', '==', uid)),
      limit(50)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as MatchRecord);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchRecommendationsForUser(uid: string): Promise<RecommendationItem[]> {
  const path = 'recommendations';
  try {
    const q = query(
      collection(db, path),
      or(where('fromUid', '==', uid), where('toUid', '==', uid)),
      limit(80)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<RecommendationItem, 'id'>),
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function sendRecommendation(params: {
  fromUid: string;
  toUid: string;
  category: 'book' | 'movie' | 'daily_life';
  title: string;
  creatorOrContext: string;
  note: string;
}): Promise<RecommendationItem> {
  const path = 'recommendations';
  try {
    const payload = {
      fromUid: params.fromUid,
      toUid: params.toUid,
      category: params.category,
      title: params.title.trim().slice(0, 120),
      creatorOrContext: params.creatorOrContext.trim().slice(0, 120),
      note: params.note.trim().slice(0, 400),
      status: 'sent' as const,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    const docRef = await addDoc(collection(db, path), payload);
    return {
      id: docRef.id,
      ...payload,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateRecommendationStatus(
  recId: string,
  status: 'saved' | 'loved'
): Promise<void> {
  const path = `recommendations/${recId}`;
  try {
    await updateDoc(doc(db, 'recommendations', recId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function fetchMatchMessages(matchId: string): Promise<ChatMessage[]> {
  const path = `matches/${matchId}/messages`;
  try {
    const q = query(collection(db, path), orderBy('createdAt', 'asc'), limit(80));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<ChatMessage, 'id'>),
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function sendMatchMessage(params: {
  matchId: string;
  senderId: string;
  text: string;
  contextTag?: string;
}): Promise<void> {
  const messagesPath = `matches/${params.matchId}/messages`;
  try {
    await addDoc(collection(db, messagesPath), {
      senderId: params.senderId,
      text: params.text.trim().slice(0, 800),
      contextTag: (params.contextTag || '').trim().slice(0, 120),
      createdAt: serverTimestamp(),
    });
    await updateDoc(doc(db, 'matches', params.matchId), {
      lastMessageAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, messagesPath);
  }
}
