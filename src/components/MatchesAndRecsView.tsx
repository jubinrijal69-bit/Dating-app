import { useEffect, useMemo, useState } from 'react';
import { BookOpen, Coffee, Film, Gift, Heart, Send } from 'lucide-react';
import { calculateCompatibility } from '../lib/matchingAlgorithm';
import { fetchMatchMessages, sendMatchMessage } from '../lib/firestoreService';
import type {
  ChatMessage,
  DatingProfile,
  MatchRecord,
  RecommendationItem,
} from '../types/dating';
import { ImageWithFallback } from './ImageWithFallback';
import { RecommendationModal } from './RecommendationModal';

interface MatchesAndRecsViewProps {
  viewer: DatingProfile;
  allProfiles: DatingProfile[];
  matches: MatchRecord[];
  recommendations: RecommendationItem[];
  initialMatchUid?: string | null;
  onSendRecommendation: (
    recipient: DatingProfile,
    payload: {
      category: 'book' | 'movie' | 'daily_life';
      title: string;
      creatorOrContext: string;
      note: string;
    }
  ) => Promise<void>;
  onUpdateRecommendationStatus: (recId: string, status: 'saved' | 'loved') => Promise<void>;
  onSwitchToDiscover: () => void;
}

export function MatchesAndRecsView({
  viewer,
  allProfiles,
  matches,
  recommendations,
  initialMatchUid,
  onSendRecommendation,
  onUpdateRecommendationStatus,
  onSwitchToDiscover,
}: MatchesAndRecsViewProps) {
  const profileMap = useMemo(() => {
    const map = new Map<string, DatingProfile>();
    for (const p of allProfiles) {
      map.set(p.uid, p);
    }
    return map;
  }, [allProfiles]);

  const enrichedMatches = useMemo(() => {
    return matches
      .map((m) => {
        const partnerUid = m.userA === viewer.uid ? m.userB : m.userA;
        const partner = profileMap.get(partnerUid);
        if (!partner || !partner.isAdultConfirmed || partner.age < 18) return null;
        const breakdown = calculateCompatibility(viewer, partner);
        return { match: m, partner, breakdown };
      })
      .filter((item): item is NonNullable<typeof item> => Boolean(item));
  }, [matches, viewer, profileMap]);

  const [selectedMatchId, setSelectedMatchId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [draftText, setDraftText] = useState('');
  const [sendingMsg, setSendingMsg] = useState(false);
  const [showRecModal, setShowRecModal] = useState(false);
  const [curatedStatusMap, setCuratedStatusMap] = useState<Record<string, 'saved' | 'loved'>>({});

  useEffect(() => {
    if (initialMatchUid) {
      const found = enrichedMatches.find((e) => e.partner.uid === initialMatchUid);
      if (found) setSelectedMatchId(found.match.matchId);
    }
  }, [initialMatchUid, enrichedMatches]);

  const activeEntry =
    enrichedMatches.find((e) => e.match.matchId === selectedMatchId) ||
    enrichedMatches[0] ||
    null;

  useEffect(() => {
    if (!activeEntry) {
      setMessages([]);
      return;
    }
    let cancelled = false;
    setLoadingMessages(true);
    fetchMatchMessages(activeEntry.match.matchId)
      .then((list) => {
        if (!cancelled) setMessages(list);
      })
      .finally(() => {
        if (!cancelled) setLoadingMessages(false);
      });
    return () => {
      cancelled = true;
    };
  }, [activeEntry?.match.matchId]);

  const partnerRecommendations = useMemo(() => {
    if (!activeEntry) return { received: [] as RecommendationItem[], sent: [] as RecommendationItem[] };
    const partnerUid = activeEntry.partner.uid;

    const realReceived = recommendations.filter(
      (r) => r.fromUid === partnerUid && r.toUid === viewer.uid
    );
    const curatedReceived: RecommendationItem[] = (
      activeEntry.partner.curatedRecommendations || []
    ).map((c) => ({
      id: c.id,
      fromUid: partnerUid,
      toUid: viewer.uid,
      category: c.category,
      title: c.title,
      creatorOrContext: c.creatorOrContext,
      note: c.note,
      status: curatedStatusMap[c.id] || 'sent',
      isCurated: true,
    }));

    const sent = recommendations.filter(
      (r) => r.fromUid === viewer.uid && r.toUid === partnerUid
    );

    return {
      received: [...realReceived, ...curatedReceived],
      sent,
    };
  }, [activeEntry, recommendations, viewer.uid, curatedStatusMap]);

  async function handleSendMessage(textOverride?: string, contextTag = '') {
    if (!activeEntry) return;
    const text = (textOverride ?? draftText).trim();
    if (!text) return;

    setSendingMsg(true);
    try {
      await sendMatchMessage({
        matchId: activeEntry.match.matchId,
        senderId: viewer.uid,
        text,
        contextTag,
      });
      if (!textOverride) setDraftText('');
      const refreshed = await fetchMatchMessages(activeEntry.match.matchId);
      setMessages(refreshed);
    } finally {
      setSendingMsg(false);
    }
  }

  function renderCategoryIcon(category: 'book' | 'movie' | 'daily_life') {
    if (category === 'book') return <BookOpen className="w-4 h-4 text-[#9F1239]" />;
    if (category === 'movie') return <Film className="w-4 h-4 text-[#9F1239]" />;
    return <Coffee className="w-4 h-4 text-[#9F1239]" />;
  }

  if (enrichedMatches.length === 0) {
    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10 pb-24 md:pb-12">
        <div className="bg-white border border-[#E4E4DF] rounded-2xl p-10 text-center space-y-4">
          <h2 className="font-display text-2xl font-semibold text-[#141413]">
            Your matches &amp; recommendation shelf will appear here
          </h2>
          <p className="text-sm text-[#575652] max-w-md mx-auto leading-relaxed">
            Like an adult profile in Discover whose favorite books, films, and daily habits align with yours to unlock mutual recommendations and chat.
          </p>
          <button
            type="button"
            onClick={onSwitchToDiscover}
            className="min-h-[44px] px-5 py-2.5 rounded-lg bg-[#9F1239] text-white text-sm font-medium hover:bg-[#881337] transition-colors whitespace-nowrap"
          >
            Browse Compatible 18+ Profiles
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8 pb-24 md:pb-10">
      <div className="grid lg:grid-cols-12 gap-8 items-start">
        {/* Left: Matches List */}
        <aside className="lg:col-span-4 bg-white border border-[#E4E4DF] rounded-2xl p-5 space-y-4">
          <div className="flex items-baseline justify-between border-b border-[#E4E4DF] pb-3">
            <h2 className="font-display text-xl font-semibold text-[#141413]">Your Matches</h2>
            <span className="text-xs text-[#6B6A65] tabular-nums">
              {enrichedMatches.length} active
            </span>
          </div>

          <div className="divide-y divide-[#F1F1EE]">
            {enrichedMatches.map(({ match, partner, breakdown }) => {
              const isSelected = activeEntry?.match.matchId === match.matchId;
              return (
                <button
                  key={match.matchId}
                  type="button"
                  onClick={() => setSelectedMatchId(match.matchId)}
                  className={`w-full py-3 px-2.5 -mx-2.5 rounded-xl flex items-center justify-between gap-3 text-left transition-colors ${
                    isSelected ? 'bg-[#F8F8F6]' : 'hover:bg-[#FAF9F7]'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-12 h-12 rounded-xl overflow-hidden shrink-0 bg-[#EFECE6]">
                      <ImageWithFallback
                        src={partner.photoUrl}
                        alt={partner.displayName}
                        nameFallback={partner.displayName[0]}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#141413] truncate">
                        {partner.displayName}, {partner.age}
                      </p>
                      <p className="text-xs text-[#6B6A65] truncate">
                        {breakdown.highlights[0] || partner.city}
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
        </aside>

        {/* Right: Active Match Workspace */}
        {activeEntry && (
          <div className="lg:col-span-8 space-y-6">
            {/* Header Summary */}
            <div className="bg-white border border-[#E4E4DF] rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 rounded-xl overflow-hidden shrink-0 bg-[#EFECE6]">
                  <ImageWithFallback
                    src={activeEntry.partner.photoUrl}
                    alt={activeEntry.partner.displayName}
                    nameFallback={activeEntry.partner.displayName[0]}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div>
                  <h2 className="font-display text-2xl font-semibold text-[#141413]">
                    {activeEntry.partner.displayName},{' '}
                    <span className="tabular-nums">{activeEntry.partner.age}</span>
                  </h2>
                  <p className="text-xs text-[#6B6A65] mt-0.5 tabular-nums">
                    {activeEntry.partner.city} · Books {activeEntry.breakdown.booksScore}% · Movies{' '}
                    {activeEntry.breakdown.moviesScore}% · Daily Life{' '}
                    {activeEntry.breakdown.dailyLifeScore}%
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-4">
                <div className="text-right">
                  <span className="font-display text-2xl font-semibold text-[#9F1239] tabular-nums">
                    {activeEntry.breakdown.overallPercentage}%
                  </span>
                  <p className="text-[11px] text-[#6B6A65]">Compatibility</p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowRecModal(true)}
                  className="min-h-[44px] px-4 py-2 rounded-lg bg-[#141413] text-white text-xs font-semibold hover:bg-[#2C2B28] inline-flex items-center gap-1.5 whitespace-nowrap"
                >
                  <Gift className="w-4 h-4" />
                  <span>Send Recommendation</span>
                </button>
              </div>
            </div>

            {/* Mutual Recommendations Shelf */}
            <div className="bg-white border border-[#E4E4DF] rounded-2xl p-6 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#E4E4DF] pb-4">
                <div>
                  <h3 className="font-display text-xl font-semibold text-[#141413]">
                    Recommended to Each Other
                  </h3>
                  <p className="text-xs text-[#6B6A65] mt-0.5">
                    Personal book, film, and daily-life picks exchanged between you and{' '}
                    {activeEntry.partner.displayName}.
                  </p>
                </div>
              </div>

              <div className="grid md:grid-cols-2 gap-6">
                {/* Received */}
                <div className="space-y-3">
                  <p className="text-xs font-semibold text-[#575652]">
                    {activeEntry.partner.displayName} recommends for you
                  </p>
                  {partnerRecommendations.received.length === 0 ? (
                    <p className="text-sm text-[#6B6A65] py-4">
                      No recommendations received yet.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {partnerRecommendations.received.map((rec) => (
                        <div
                          key={rec.id}
                          className="p-4 rounded-xl bg-[#FAF9F6] border border-[#E4E4DF] space-y-2"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-center gap-2">
                              {renderCategoryIcon(rec.category)}
                              <span className="text-sm font-semibold text-[#141413]">
                                {rec.title}
                              </span>
                            </div>
                            <span className="text-[11px] font-medium text-[#6B6A65] shrink-0">
                              {rec.status === 'loved'
                                ? 'Loved'
                                : rec.status === 'saved'
                                  ? 'Saved'
                                  : 'New'}
                            </span>
                          </div>
                          <p className="text-xs text-[#6B6A65]">{rec.creatorOrContext}</p>
                          <p className="text-sm text-[#292826] leading-relaxed">“{rec.note}”</p>
                          <div className="pt-1 flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                if (rec.isCurated) {
                                  setCuratedStatusMap((prev) => ({ ...prev, [rec.id]: 'saved' }));
                                } else {
                                  void onUpdateRecommendationStatus(rec.id, 'saved');
                                }
                              }}
                              className="min-h-[36px] px-3 py-1 rounded-lg border border-[#D8D7D0] bg-white text-xs font-medium text-[#141413] hover:bg-[#F1F1EE]"
                            >
                              Save to List
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                if (rec.isCurated) {
                                  setCuratedStatusMap((prev) => ({ ...prev, [rec.id]: 'loved' }));
                                } else {
                                  void onUpdateRecommendationStatus(rec.id, 'loved');
                                }
                              }}
                              className="min-h-[36px] px-3 py-1 rounded-lg bg-[#9F1239] text-white text-xs font-medium hover:bg-[#881337] inline-flex items-center gap-1"
                            >
                              <Heart className="w-3.5 h-3.5" />
                              <span>Love Pick</span>
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Sent */}
                <div className="space-y-3">
                  <p className="text-xs font-semibold text-[#575652]">
                    Your recommendations to {activeEntry.partner.displayName}
                  </p>
                  {partnerRecommendations.sent.length === 0 ? (
                    <div className="p-4 rounded-xl border border-dashed border-[#D8D7D0] space-y-2.5">
                      <p className="text-sm text-[#575652]">
                        Share a book, movie, or neighborhood spot {activeEntry.partner.displayName} might love.
                      </p>
                      <button
                        type="button"
                        onClick={() => setShowRecModal(true)}
                        className="min-h-[40px] px-4 py-1.5 rounded-lg border border-[#141413] text-xs font-semibold text-[#141413] hover:bg-[#F8F8F6]"
                      >
                        Send First Recommendation
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {partnerRecommendations.sent.map((rec) => (
                        <div
                          key={rec.id}
                          className="p-4 rounded-xl bg-white border border-[#E4E4DF] space-y-1.5"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-center gap-2">
                              {renderCategoryIcon(rec.category)}
                              <span className="text-sm font-semibold text-[#141413]">
                                {rec.title}
                              </span>
                            </div>
                            <span className="text-[11px] font-medium text-[#6B6A65] shrink-0">
                              {rec.status === 'loved'
                                ? 'Loved'
                                : rec.status === 'saved'
                                  ? 'Saved'
                                  : 'Sent'}
                            </span>
                          </div>
                          <p className="text-xs text-[#6B6A65]">{rec.creatorOrContext}</p>
                          <p className="text-sm text-[#292826] leading-relaxed">“{rec.note}”</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Conversation & Icebreaker Thread */}
            <div className="bg-white border border-[#E4E4DF] rounded-2xl p-6 space-y-4">
              <div className="border-b border-[#E4E4DF] pb-3 flex items-center justify-between">
                <h3 className="font-display text-xl font-semibold text-[#141413]">
                  Conversation
                </h3>
                <span className="text-xs text-[#6B6A65]">
                  {activeEntry.breakdown.sharedBooks[0]
                    ? `Shared read: ${activeEntry.breakdown.sharedBooks[0]}`
                    : activeEntry.breakdown.sharedMovies[0]
                      ? `Shared film: ${activeEntry.breakdown.sharedMovies[0]}`
                      : 'Start with an icebreaker'}
                </span>
              </div>

              <div className="space-y-3 max-h-80 overflow-y-auto pr-1">
                {activeEntry.partner.curatedGreeting && (
                  <div className="max-w-[85%] rounded-xl bg-[#F8F8F6] border border-[#E4E4DF] px-4 py-3 text-sm text-[#141413]">
                    <p className="text-[11px] font-semibold text-[#6B6A65] mb-1">
                      {activeEntry.partner.displayName}
                    </p>
                    <p>{activeEntry.partner.curatedGreeting}</p>
                  </div>
                )}

                {loadingMessages ? (
                  <p className="text-xs text-[#6B6A65] py-2">Loading messages...</p>
                ) : messages.length === 0 && !activeEntry.partner.curatedGreeting ? (
                  <p className="text-sm text-[#6B6A65] py-3">
                    Break the ice using one of {activeEntry.partner.displayName}’s prompt answers below.
                  </p>
                ) : (
                  messages.map((msg) => {
                    const isMine = msg.senderId === viewer.uid;
                    return (
                      <div
                        key={msg.id}
                        className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}
                      >
                        <div
                          className={`max-w-[85%] rounded-xl px-4 py-2.5 text-sm ${
                            isMine
                              ? 'bg-[#141413] text-white'
                              : 'bg-[#F8F8F6] border border-[#E4E4DF] text-[#141413]'
                          }`}
                        >
                          {msg.contextTag && (
                            <p
                              className={`text-[11px] mb-1 ${
                                isMine ? 'text-white/75' : 'text-[#6B6A65]'
                              }`}
                            >
                              Re: {msg.contextTag}
                            </p>
                          )}
                          <p className="leading-relaxed">{msg.text}</p>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {/* Quick Icebreaker Starters */}
              {activeEntry.partner.icebreakers.length > 0 && (
                <div className="flex flex-wrap gap-2 pt-2 border-t border-[#F1F1EE]">
                  {activeEntry.partner.icebreakers.slice(0, 2).map((ib) => (
                    <button
                      key={ib.questionId}
                      type="button"
                      disabled={sendingMsg}
                      onClick={() =>
                        handleSendMessage(
                          `Loved your answer about "${ib.answer.slice(0, 48)}..." — tell me more!`,
                          ib.question.slice(0, 80)
                        )
                      }
                      className="min-h-[38px] px-3 py-1.5 rounded-lg border border-[#E4E4DF] bg-[#FAF9F6] text-xs font-medium text-[#353431] hover:border-[#9F1239] transition-colors text-left"
                    >
                      Reply to: {ib.question.slice(0, 46)}...
                    </button>
                  ))}
                </div>
              )}

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void handleSendMessage();
                }}
                className="flex gap-2 pt-1"
              >
                <input
                  type="text"
                  maxLength={800}
                  value={draftText}
                  onChange={(e) => setDraftText(e.target.value)}
                  placeholder={`Write to ${activeEntry.partner.displayName}...`}
                  className="flex-1 min-h-[44px] px-3.5 py-2 rounded-lg border border-[#D8D7D0] text-sm text-[#141413] focus:outline-none focus:ring-2 focus:ring-[#9F1239]/25"
                />
                <button
                  type="submit"
                  disabled={sendingMsg || !draftText.trim()}
                  className="min-h-[44px] px-5 py-2 rounded-lg bg-[#9F1239] text-white text-sm font-medium hover:bg-[#881337] disabled:opacity-50 inline-flex items-center gap-1.5 whitespace-nowrap"
                >
                  <Send className="w-4 h-4" />
                  <span>Send</span>
                </button>
              </form>
            </div>
          </div>
        )}
      </div>

      {showRecModal && activeEntry && (
        <RecommendationModal
          recipientName={activeEntry.partner.displayName}
          onClose={() => setShowRecModal(false)}
          onSubmit={(payload) => onSendRecommendation(activeEntry.partner, payload)}
        />
      )}
    </div>
  );
}
