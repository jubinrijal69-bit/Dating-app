import { useMemo, useState } from 'react';
import { BookOpen, Film, Gift, Heart, MessageCircle, Search, X } from 'lucide-react';
import { calculateCompatibility, matchesDiscoveryPreferences } from '../lib/matchingAlgorithm';
import type { DatingProfile, SwipeRecord } from '../types/dating';
import { CompatibilityBreakdownCard } from './CompatibilityBreakdownCard';
import { ImageWithFallback } from './ImageWithFallback';
import { RecommendationModal } from './RecommendationModal';

interface DiscoverViewProps {
  viewer: DatingProfile;
  candidates: DatingProfile[];
  swipes: SwipeRecord[];
  onSwipe: (
    candidate: DatingProfile,
    decision: 'like' | 'pass',
    compatibilityScore: number,
    highlights: string[]
  ) => Promise<{ matched: boolean }>;
  onSendRecommendation: (
    recipient: DatingProfile,
    payload: {
      category: 'book' | 'movie' | 'daily_life';
      title: string;
      creatorOrContext: string;
      note: string;
    }
  ) => Promise<void>;
  onOpenMatchChat: (candidateUid: string) => void;
}

type FilterTab = 'all' | 'high_match' | 'shared_books' | 'shared_movies';

export function DiscoverView({
  viewer,
  candidates,
  swipes,
  onSwipe,
  onSendRecommendation,
  onOpenMatchChat,
}: DiscoverViewProps) {
  const [filterTab, setFilterTab] = useState<FilterTab>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [minAge, setMinAge] = useState(18);
  const [selectedUid, setSelectedUid] = useState<string | null>(null);
  const [recModalCandidate, setRecModalCandidate] = useState<DatingProfile | null>(null);
  const [busyUid, setBusyUid] = useState<string | null>(null);
  const [bannerMessage, setBannerMessage] = useState<{
    text: string;
    matchedUid?: string;
  } | null>(null);

  const swipedMap = useMemo(() => {
    const map = new Map<string, SwipeRecord>();
    for (const s of swipes) {
      map.set(s.toUid, s);
    }
    return map;
  }, [swipes]);

  const rankedCandidates = useMemo(() => {
    const list = candidates
      .filter((c) => matchesDiscoveryPreferences(viewer, c, minAge, 99))
      .map((profile) => ({
        profile,
        breakdown: calculateCompatibility(viewer, profile),
        previousSwipe: swipedMap.get(profile.uid),
      }))
      .sort((a, b) => b.breakdown.overallPercentage - a.breakdown.overallPercentage);

    return list.filter(({ profile, breakdown }) => {
      if (filterTab === 'high_match' && breakdown.overallPercentage < 70) return false;
      if (
        filterTab === 'shared_books' &&
        breakdown.sharedBooks.length === 0 &&
        breakdown.sharedBookGenres.length === 0
      ) {
        return false;
      }
      if (
        filterTab === 'shared_movies' &&
        breakdown.sharedMovies.length === 0 &&
        breakdown.sharedMovieGenres.length === 0
      ) {
        return false;
      }

      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        const hay = [
          profile.displayName,
          profile.city,
          ...profile.favoriteBooks,
          ...profile.favoriteMovies,
          ...profile.bookGenres,
          ...profile.movieGenres,
        ]
          .join(' ')
          .toLowerCase();
        return hay.includes(q);
      }
      return true;
    });
  }, [candidates, viewer, minAge, swipedMap, filterTab, searchQuery]);

  const activeEntry =
    rankedCandidates.find((entry) => entry.profile.uid === selectedUid) ||
    rankedCandidates.find((entry) => !entry.previousSwipe) ||
    rankedCandidates[0] ||
    null;

  async function handleDecision(decision: 'like' | 'pass') {
    if (!activeEntry) return;
    const { profile, breakdown } = activeEntry;
    setBusyUid(profile.uid);
    try {
      const result = await onSwipe(
        profile,
        decision,
        breakdown.overallPercentage,
        breakdown.highlights
      );
      if (result.matched) {
        setBannerMessage({
          text: `It's a ${breakdown.overallPercentage}% match with ${profile.displayName}. You can now exchange recommendations and chat.`,
          matchedUid: profile.uid,
        });
      } else if (decision === 'like') {
        setBannerMessage({
          text: `You liked ${profile.displayName} (${breakdown.overallPercentage}% compatibility).`,
        });
      }

      const nextUnseen = rankedCandidates.find(
        (item) => item.profile.uid !== profile.uid && !swipedMap.has(item.profile.uid)
      );
      if (nextUnseen) {
        setSelectedUid(nextUnseen.profile.uid);
      }
    } finally {
      setBusyUid(null);
    }
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6 pb-24 md:pb-10">
      {/* Filter & Search Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-[#E4E4DF] pb-5">
        <div className="flex flex-wrap items-center gap-1.5 bg-[#EFECE6] p-1 rounded-xl w-fit">
          {(
            [
              ['all', 'All 18+ Profiles'],
              ['high_match', '70%+ Match'],
              ['shared_books', 'Book Affinity'],
              ['shared_movies', 'Cinema Affinity'],
            ] as [FilterTab, string][]
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setFilterTab(id)}
              className={`min-h-[40px] px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                filterTab === id
                  ? 'bg-white text-[#141413] shadow-xs'
                  : 'text-[#575652] hover:text-[#141413]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 sm:w-64">
            <Search className="w-4 h-4 text-[#6B6A65] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter by book, film, or city..."
              aria-label="Filter profiles by book, film, or city"
              className="w-full min-h-[44px] pl-9 pr-3 py-2 rounded-lg border border-[#D8D7D0] bg-white text-sm text-[#141413] focus:outline-none focus:ring-2 focus:ring-[#9F1239]/25"
            />
          </div>

          <label className="flex items-center gap-2 text-xs font-medium text-[#575652] whitespace-nowrap">
            <span>Min Age</span>
            <select
              value={minAge}
              onChange={(e) => setMinAge(Math.max(18, Number(e.target.value)))}
              aria-label="Minimum age filter"
              className="min-h-[44px] px-2.5 py-1.5 rounded-lg border border-[#D8D7D0] bg-white text-sm text-[#141413] tabular-nums"
            >
              {[18, 21, 24, 27, 30, 35].map((ageOpt) => (
                <option key={ageOpt} value={ageOpt}>
                  {ageOpt}+
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>

      {bannerMessage && (
        <div className="bg-white border border-[#9F1239]/30 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-sm font-medium text-[#141413]">{bannerMessage.text}</p>
          <div className="flex items-center gap-2 shrink-0">
            {bannerMessage.matchedUid && (
              <button
                type="button"
                onClick={() => onOpenMatchChat(bannerMessage.matchedUid!)}
                className="min-h-[40px] px-4 py-1.5 rounded-lg bg-[#9F1239] text-white text-xs font-semibold hover:bg-[#881337] whitespace-nowrap"
              >
                Open Match &amp; Recommendations
              </button>
            )}
            <button
              type="button"
              onClick={() => setBannerMessage(null)}
              aria-label="Dismiss notice"
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-[#575652] hover:bg-[#F1F1EE]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {!activeEntry ? (
        <div className="bg-white border border-[#E4E4DF] rounded-2xl p-10 text-center space-y-3">
          <h2 className="font-display text-2xl font-semibold text-[#141413]">
            No profiles match those filters right now
          </h2>
          <p className="text-sm text-[#575652] max-w-md mx-auto">
            Try clearing your search term or switching back to All 18+ Profiles to explore more literary and cinema matches.
          </p>
          <button
            type="button"
            onClick={() => {
              setFilterTab('all');
              setSearchQuery('');
              setMinAge(18);
            }}
            className="min-h-[44px] px-5 py-2 rounded-lg bg-[#141413] text-white text-sm font-medium hover:bg-[#2C2B28] whitespace-nowrap"
          >
            Reset Discovery Filters
          </button>
        </div>
      ) : (
        <div className="grid lg:grid-cols-12 gap-8 items-start">
          {/* Primary Profile Card */}
          <div className="lg:col-span-8 bg-white border border-[#E4E4DF] rounded-2xl overflow-hidden">
            <div className="grid md:grid-cols-12 items-stretch">
              <div className="md:col-span-5 relative min-h-[320px] md:min-h-[380px] bg-[#EFECE6]">
                <ImageWithFallback
                  src={activeEntry.profile.photoUrl}
                  alt={`Portrait of ${activeEntry.profile.displayName}`}
                  nameFallback={activeEntry.profile.displayName}
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-x-0 bottom-0 p-4 bg-gradient-to-t from-black/80 via-black/40 to-transparent text-white">
                  <div className="flex items-end justify-between gap-2">
                    <div>
                      <h2 className="font-display text-2xl font-semibold leading-tight">
                        {activeEntry.profile.displayName},{' '}
                        <span className="tabular-nums">{activeEntry.profile.age}</span>
                      </h2>
                      <p className="text-xs text-white/85 mt-0.5">
                        {activeEntry.profile.city} · Verified 18+
                      </p>
                    </div>
                    <div className="text-right">
                      <span className="font-display text-2xl font-semibold tabular-nums">
                        {activeEntry.breakdown.overallPercentage}%
                      </span>
                      <p className="text-[11px] text-white/85">Match</p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="md:col-span-7 p-6 sm:p-7 flex flex-col justify-between space-y-6">
                <div className="space-y-5">
                  <p className="text-sm sm:text-base text-[#292826] leading-relaxed">
                    {activeEntry.profile.bio}
                  </p>

                  <div className="grid sm:grid-cols-2 gap-5 pt-4 border-t border-[#E4E4DF]">
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-[#6B6A65]">
                        <BookOpen className="w-3.5 h-3.5 text-[#9F1239]" />
                        <span>Favorite Books</span>
                      </div>
                      <p className="text-sm text-[#141413] leading-relaxed">
                        {activeEntry.profile.favoriteBooks.join(' · ')}
                      </p>
                      <p className="text-xs text-[#6B6A65]">
                        {activeEntry.profile.bookGenres.join(' / ')}
                      </p>
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-[#6B6A65]">
                        <Film className="w-3.5 h-3.5 text-[#9F1239]" />
                        <span>Favorite Movies</span>
                      </div>
                      <p className="text-sm text-[#141413] leading-relaxed">
                        {activeEntry.profile.favoriteMovies.join(' · ')}
                      </p>
                      <p className="text-xs text-[#6B6A65]">
                        {activeEntry.profile.movieGenres.join(' / ')}
                      </p>
                    </div>
                  </div>

                  {/* Icebreaker Answers */}
                  <div className="pt-4 border-t border-[#E4E4DF] space-y-3">
                    <p className="text-xs font-semibold text-[#6B6A65]">Icebreaker Answers</p>
                    <div className="space-y-3">
                      {activeEntry.profile.icebreakers.slice(0, 2).map((ib) => (
                        <div key={ib.questionId} className="space-y-1">
                          <p className="text-xs font-medium text-[#575652]">{ib.question}</p>
                          <p className="text-sm text-[#141413] leading-relaxed">“{ib.answer}”</p>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Action Bar */}
                <div className="pt-4 border-t border-[#E4E4DF] flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <button
                      type="button"
                      disabled={busyUid === activeEntry.profile.uid}
                      onClick={() => handleDecision('pass')}
                      className="min-h-[44px] px-4 py-2 rounded-lg border border-[#D8D7D0] text-sm font-medium text-[#575652] hover:bg-[#F8F8F6] transition-colors whitespace-nowrap"
                    >
                      Pass
                    </button>
                    <button
                      type="button"
                      onClick={() => setRecModalCandidate(activeEntry.profile)}
                      className="min-h-[44px] px-4 py-2 rounded-lg border border-[#D8D7D0] text-sm font-medium text-[#141413] hover:bg-[#F8F8F6] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                    >
                      <Gift className="w-4 h-4 text-[#9F1239]" />
                      <span>Recommend Pick</span>
                    </button>
                  </div>

                  {activeEntry.previousSwipe?.decision === 'like' ? (
                    <button
                      type="button"
                      onClick={() => onOpenMatchChat(activeEntry.profile.uid)}
                      className="min-h-[44px] px-5 py-2 rounded-lg bg-[#141413] text-white text-sm font-medium inline-flex items-center gap-2 whitespace-nowrap"
                    >
                      <MessageCircle className="w-4 h-4" />
                      <span>Liked · View Thread</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={busyUid === activeEntry.profile.uid}
                      onClick={() => handleDecision('like')}
                      className="min-h-[44px] px-5 py-2 rounded-lg bg-[#9F1239] text-white text-sm font-semibold hover:bg-[#881337] disabled:opacity-50 inline-flex items-center gap-2 transition-colors whitespace-nowrap"
                    >
                      <Heart className="w-4 h-4" />
                      <span>
                        {busyUid === activeEntry.profile.uid ? 'Connecting...' : 'Like & Connect'}
                      </span>
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Curated Offer Preview */}
            {activeEntry.profile.curatedRecommendations &&
              activeEntry.profile.curatedRecommendations.length > 0 && (
                <div className="border-t border-[#E4E4DF] bg-[#FAF9F6] px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="text-xs text-[#4A4945]">
                    <span className="font-semibold text-[#141413]">
                      {activeEntry.profile.displayName} recommends:{' '}
                    </span>
                    {activeEntry.profile.curatedRecommendations[0].title} (
                    {activeEntry.profile.curatedRecommendations[0].creatorOrContext}) — “
                    {activeEntry.profile.curatedRecommendations[0].note}”
                  </div>
                  <button
                    type="button"
                    onClick={() => setRecModalCandidate(activeEntry.profile)}
                    className="text-xs font-semibold text-[#9F1239] hover:underline whitespace-nowrap shrink-0"
                  >
                    Send one back
                  </button>
                </div>
              )}
          </div>

          {/* Right Column: Compatibility Breakdown + Member Queue */}
          <div className="lg:col-span-4 space-y-6">
            <CompatibilityBreakdownCard
              breakdown={activeEntry.breakdown}
              candidateName={activeEntry.profile.displayName}
            />

            <div className="bg-white border border-[#E4E4DF] rounded-2xl p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-base font-semibold text-[#141413]">
                  Compatible Adults (18+)
                </h3>
                <span className="text-xs text-[#6B6A65] tabular-nums">
                  {rankedCandidates.length} profiles
                </span>
              </div>
              <div className="divide-y divide-[#F1F1EE]">
                {rankedCandidates.map(({ profile, breakdown, previousSwipe }) => {
                  const isCurrent = profile.uid === activeEntry.profile.uid;
                  return (
                    <button
                      key={profile.uid}
                      type="button"
                      onClick={() => setSelectedUid(profile.uid)}
                      className={`w-full py-2.5 px-2.5 -mx-2.5 rounded-lg flex items-center justify-between gap-3 text-left transition-colors ${
                        isCurrent ? 'bg-[#F8F8F6]' : 'hover:bg-[#FAF9F7]'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-10 h-10 rounded-lg overflow-hidden shrink-0 bg-[#EFECE6]">
                          <ImageWithFallback
                            src={profile.photoUrl}
                            alt={profile.displayName}
                            nameFallback={profile.displayName[0]}
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-[#141413] truncate">
                            {profile.displayName}, {profile.age}
                          </p>
                          <p className="text-xs text-[#6B6A65] truncate">
                            {profile.city}
                            {previousSwipe ? ` · ${previousSwipe.decision === 'like' ? 'Liked' : 'Passed'}` : ''}
                          </p>
                        </div>
                      </div>
                      <span className="text-sm font-semibold text-[#9F1239] tabular-nums shrink-0">
                        {breakdown.overallPercentage}%
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {recModalCandidate && (
        <RecommendationModal
          recipientName={recModalCandidate.displayName}
          onClose={() => setRecModalCandidate(null)}
          onSubmit={(payload) => onSendRecommendation(recModalCandidate, payload)}
        />
      )}
    </div>
  );
}
