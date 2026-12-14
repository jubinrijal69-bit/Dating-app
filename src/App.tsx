import { useCallback, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { Compass, Heart, MessageSquareQuote, User as UserIcon } from 'lucide-react';
import { AdultOnboardingGate } from './components/AdultOnboardingGate';
import { DiscoverView } from './components/DiscoverView';
import { ErrorBoundary } from './components/ErrorBoundary';
import { IcebreakersView } from './components/IcebreakersView';
import { LandingAndAuth } from './components/LandingAndAuth';
import { MatchesAndRecsView } from './components/MatchesAndRecsView';
import { CURATED_PROFILES } from './data/curatedProfiles';
import { filterVerifiedAdultProfiles } from './lib/ageGate';
import { auth, googleProvider } from './lib/firebase';
import {
  fetchAdultCommunityProfiles,
  fetchIncomingLikes,
  fetchMySwipes,
  fetchPrivateBirthDate,
  fetchRecommendationsForUser,
  fetchUserMatches,
  fetchUserProfile,
  recordSwipeAndMaybeMatch,
  saveUserProfileAndPrivateInfo,
  sendRecommendation,
  updateRecommendationStatus,
} from './lib/firestoreService';
import type {
  DatingProfile,
  IcebreakerAnswer,
  MatchRecord,
  RecommendationItem,
  SwipeRecord,
} from './types/dating';

type AppTab = 'discover' | 'matches' | 'icebreakers' | 'profile';

function AppShell() {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState('');

  const [loadingProfile, setLoadingProfile] = useState(false);
  const [myProfile, setMyProfile] = useState<DatingProfile | null>(null);
  const [myBirthDate, setMyBirthDate] = useState<string | null>(null);

  const [communityProfiles, setCommunityProfiles] = useState<DatingProfile[]>([]);
  const [swipes, setSwipes] = useState<SwipeRecord[]>([]);
  const [incomingLikes, setIncomingLikes] = useState<SwipeRecord[]>([]);
  const [matches, setMatches] = useState<MatchRecord[]>([]);
  const [recommendations, setRecommendations] = useState<RecommendationItem[]>([]);

  const [activeTab, setActiveTab] = useState<AppTab>('discover');
  const [focusedMatchUid, setFocusedMatchUid] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  const loadWorkspaceData = useCallback(async (uid: string) => {
    setLoadingProfile(true);
    try {
      const [profile, birthDate] = await Promise.all([
        fetchUserProfile(uid),
        fetchPrivateBirthDate(uid),
      ]);
      setMyProfile(profile);
      setMyBirthDate(birthDate);

      if (profile && profile.isAdultConfirmed && profile.age >= 18) {
        const [realProfiles, mySwipes, likesToMe, myMatches, myRecs] = await Promise.all([
          fetchAdultCommunityProfiles(),
          fetchMySwipes(uid),
          fetchIncomingLikes(uid),
          fetchUserMatches(uid),
          fetchRecommendationsForUser(uid),
        ]);
        setCommunityProfiles(realProfiles);
        setSwipes(mySwipes);
        setIncomingLikes(likesToMe);
        setMatches(myMatches);
        setRecommendations(myRecs);
      }
    } finally {
      setLoadingProfile(false);
    }
  }, []);

  useEffect(() => {
    if (!authReady || !user) {
      setMyProfile(null);
      setMyBirthDate(null);
      return;
    }
    void loadWorkspaceData(user.uid);
  }, [authReady, user, loadWorkspaceData]);

  const allAdultCandidates = useMemo(() => {
    const mergedMap = new Map<string, DatingProfile>();
    for (const p of CURATED_PROFILES) {
      mergedMap.set(p.uid, p);
    }
    for (const p of communityProfiles) {
      mergedMap.set(p.uid, p);
    }
    if (myProfile) {
      mergedMap.delete(myProfile.uid);
    }
    return filterVerifiedAdultProfiles(Array.from(mergedMap.values()));
  }, [communityProfiles, myProfile]);

  async function handleSignIn() {
    setAuthError('');
    setSigningIn(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      setAuthError(
        error instanceof Error ? error.message : 'Unable to sign in with Google right now.'
      );
    } finally {
      setSigningIn(false);
    }
  }

  async function handleSignOut() {
    await signOut(auth);
    setActiveTab('discover');
  }

  async function handleSaveProfile(payload: {
    birthDate: string;
    profile: Omit<DatingProfile, 'uid' | 'createdAt' | 'updatedAt'>;
  }) {
    if (!user) return;
    const isNew = !myProfile;
    await saveUserProfileAndPrivateInfo({
      uid: user.uid,
      email: user.email || '',
      birthDate: payload.birthDate,
      profile: payload.profile,
      isNewProfile: isNew,
    });
    await loadWorkspaceData(user.uid);
    if (activeTab === 'profile') {
      setActiveTab('discover');
    }
  }

  async function handleSwipe(
    candidate: DatingProfile,
    decision: 'like' | 'pass',
    compatibilityScore: number,
    highlights: string[]
  ): Promise<{ matched: boolean }> {
    if (!user) return { matched: false };
    const incomingLike = incomingLikes.some((s) => s.fromUid === candidate.uid);
    const result = await recordSwipeAndMaybeMatch({
      fromUid: user.uid,
      toProfile: candidate,
      decision,
      compatibilityScore,
      sharedHighlights: highlights,
      incomingLikeFromCandidate: incomingLike,
    });

    const [updatedSwipes, updatedMatches] = await Promise.all([
      fetchMySwipes(user.uid),
      fetchUserMatches(user.uid),
    ]);
    setSwipes(updatedSwipes);
    setMatches(updatedMatches);
    return { matched: result.matched };
  }

  async function handleSendRecommendation(
    recipient: DatingProfile,
    payload: {
      category: 'book' | 'movie' | 'daily_life';
      title: string;
      creatorOrContext: string;
      note: string;
    }
  ) {
    if (!user) return;
    const created = await sendRecommendation({
      fromUid: user.uid,
      toUid: recipient.uid,
      ...payload,
    });
    setRecommendations((prev) => [created, ...prev]);
  }

  async function handleUpdateRecStatus(recId: string, status: 'saved' | 'loved') {
    await updateRecommendationStatus(recId, status);
    setRecommendations((prev) =>
      prev.map((item) => (item.id === recId ? { ...item, status } : item))
    );
  }

  async function handleSaveIcebreakers(answers: IcebreakerAnswer[]) {
    if (!user || !myProfile || !myBirthDate) return;
    await saveUserProfileAndPrivateInfo({
      uid: user.uid,
      email: user.email || '',
      birthDate: myBirthDate,
      profile: {
        ...myProfile,
        icebreakers: answers,
      },
      isNewProfile: false,
    });
    setMyProfile((prev) => (prev ? { ...prev, icebreakers: answers } : prev));
  }

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#F8F8F6] flex items-center justify-center p-6">
        <p className="text-sm text-[#575652]">Loading Folio &amp; Frame...</p>
      </div>
    );
  }

  if (!user) {
    return (
      <LandingAndAuth
        onSignIn={handleSignIn}
        signingIn={signingIn}
        authError={authError}
      />
    );
  }

  if (loadingProfile && !myProfile) {
    return (
      <div className="min-h-screen bg-[#F8F8F6] flex items-center justify-center p-6">
        <p className="text-sm text-[#575652]">Checking your 18+ member profile...</p>
      </div>
    );
  }

  // Mandatory 18+ Verification & Profile Setup Gate
  if (!myProfile || !myProfile.isAdultConfirmed || myProfile.age < 18) {
    return (
      <AdultOnboardingGate
        uid={user.uid}
        email={user.email || ''}
        defaultDisplayName={user.displayName || ''}
        defaultPhotoUrl={user.photoURL || ''}
        existingProfile={myProfile}
        existingBirthDate={myBirthDate}
        onSave={handleSaveProfile}
        onSignOut={handleSignOut}
        mode="onboarding"
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#F8F8F6] text-[#141413] flex flex-col">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="border-b border-[#E4E4DF] bg-[#F8F8F6]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => setActiveTab('discover')}
            className="font-display text-xl font-semibold tracking-tight text-[#141413] whitespace-nowrap shrink-0 text-left"
          >
            Folio &amp; Frame
          </button>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium">
            {(
              [
                ['discover', 'Discover'],
                ['matches', `Matches (${matches.length})`],
                ['icebreakers', 'Icebreakers'],
                ['profile', 'My Profile'],
              ] as [AppTab, string][]
            ).map(([tab, label]) => (
              <button
                key={tab}
                type="button"
                onClick={() => setActiveTab(tab)}
                className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                  activeTab === tab
                    ? 'border-[#9F1239] text-[#141413] font-semibold'
                    : 'border-transparent text-[#575652] hover:text-[#141413]'
                }`}
              >
                {label}
              </button>
            ))}
          </nav>

          <button
            type="button"
            onClick={handleSignOut}
            className="min-h-[40px] px-4 py-1.5 rounded-lg border border-[#D8D7D0] bg-white text-xs font-semibold text-[#141413] hover:bg-[#F1F1EE] transition-colors whitespace-nowrap shrink-0"
          >
            Sign Out
          </button>
        </div>
      </header>

      <main className="flex-1">
        {activeTab === 'discover' && (
          <DiscoverView
            viewer={myProfile}
            candidates={allAdultCandidates}
            swipes={swipes}
            onSwipe={handleSwipe}
            onSendRecommendation={handleSendRecommendation}
            onOpenMatchChat={(uid) => {
              setFocusedMatchUid(uid);
              setActiveTab('matches');
            }}
          />
        )}

        {activeTab === 'matches' && (
          <MatchesAndRecsView
            viewer={myProfile}
            allProfiles={allAdultCandidates}
            matches={matches}
            recommendations={recommendations}
            initialMatchUid={focusedMatchUid}
            onSendRecommendation={handleSendRecommendation}
            onUpdateRecommendationStatus={handleUpdateRecStatus}
            onSwitchToDiscover={() => setActiveTab('discover')}
          />
        )}

        {activeTab === 'icebreakers' && (
          <IcebreakersView
            viewer={myProfile}
            candidates={allAdultCandidates}
            onSaveIcebreakers={handleSaveIcebreakers}
            onSendRecommendation={handleSendRecommendation}
            onLikeCandidate={async (candidate, score, highlights) => {
              const res = await handleSwipe(candidate, 'like', score, highlights);
              if (res.matched) {
                setFocusedMatchUid(candidate.uid);
                setActiveTab('matches');
              }
            }}
          />
        )}

        {activeTab === 'profile' && (
          <div className="max-w-4xl mx-auto px-4 sm:px-6 py-6 sm:py-8 pb-24 md:pb-12">
            <AdultOnboardingGate
              uid={user.uid}
              email={user.email || ''}
              defaultDisplayName={myProfile.displayName}
              defaultPhotoUrl={myProfile.photoUrl}
              existingProfile={myProfile}
              existingBirthDate={myBirthDate}
              onSave={handleSaveProfile}
              mode="edit"
            />
          </div>
        )}
      </main>

      {/* Mobile Bottom Navigation Bar (56px height, well within 15% mobile sticky cap) */}
      <nav
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-14 bg-white/95 backdrop-blur-md border-t border-[#E4E4DF] grid grid-cols-4 items-center"
        aria-label="Mobile navigation"
      >
        {(
          [
            ['discover', 'Discover', Compass],
            ['matches', 'Matches', Heart],
            ['icebreakers', 'Prompts', MessageSquareQuote],
            ['profile', 'Profile', UserIcon],
          ] as [AppTab, string, typeof Compass][]
        ).map(([tab, label, Icon]) => {
          const active = activeTab === tab;
          return (
            <button
              key={tab}
              type="button"
              onClick={() => setActiveTab(tab)}
              className={`h-full flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium ${
                active ? 'text-[#9F1239]' : 'text-[#575652]'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppShell />
    </ErrorBoundary>
  );
}
