import { useMemo, useState } from 'react';
import { Gift, Heart } from 'lucide-react';
import { ICEBREAKER_PROMPTS } from '../data/catalog';
import { calculateCompatibility } from '../lib/matchingAlgorithm';
import type { DatingProfile, IcebreakerAnswer } from '../types/dating';
import { ImageWithFallback } from './ImageWithFallback';
import { RecommendationModal } from './RecommendationModal';

interface IcebreakersViewProps {
  viewer: DatingProfile;
  candidates: DatingProfile[];
  onSaveIcebreakers: (answers: IcebreakerAnswer[]) => Promise<void>;
  onSendRecommendation: (
    recipient: DatingProfile,
    payload: {
      category: 'book' | 'movie' | 'daily_life';
      title: string;
      creatorOrContext: string;
      note: string;
    }
  ) => Promise<void>;
  onLikeCandidate: (
    candidate: DatingProfile,
    compatibilityScore: number,
    highlights: string[]
  ) => Promise<void>;
}

export function IcebreakersView({
  viewer,
  candidates,
  onSaveIcebreakers,
  onSendRecommendation,
  onLikeCandidate,
}: IcebreakersViewProps) {
  const [selectedPromptId, setSelectedPromptId] = useState(ICEBREAKER_PROMPTS[0].id);
  const [answers, setAnswers] = useState<IcebreakerAnswer[]>(viewer.icebreakers);
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState('');
  const [recTarget, setRecTarget] = useState<DatingProfile | null>(null);

  const activePrompt =
    ICEBREAKER_PROMPTS.find((p) => p.id === selectedPromptId) || ICEBREAKER_PROMPTS[0];

  const myAnswer = answers.find((a) => a.questionId === activePrompt.id)?.answer || '';

  function handleAnswerChange(val: string) {
    setSavedNotice('');
    const idx = answers.findIndex((a) => a.questionId === activePrompt.id);
    if (idx >= 0) {
      const next = [...answers];
      next[idx] = {
        questionId: activePrompt.id,
        question: activePrompt.question,
        answer: val,
      };
      setAnswers(next);
    } else if (answers.length < 6) {
      setAnswers([
        ...answers,
        {
          questionId: activePrompt.id,
          question: activePrompt.question,
          answer: val,
        },
      ]);
    }
  }

  async function handleSave() {
    const clean = answers.filter((a) => a.answer.trim().length >= 2).slice(0, 6);
    if (clean.length === 0) return;
    setSaving(true);
    try {
      await onSaveIcebreakers(clean);
      setSavedNotice('Saved to your profile.');
    } finally {
      setSaving(false);
    }
  }

  const memberResponses = useMemo(() => {
    return candidates
      .filter((c) => c.uid !== viewer.uid && c.isAdultConfirmed && c.age >= 18)
      .map((profile) => {
        const answer = profile.icebreakers.find((ib) => ib.questionId === activePrompt.id);
        const breakdown = calculateCompatibility(viewer, profile);
        return { profile, answer, breakdown };
      })
      .filter((item) => Boolean(item.answer))
      .sort((a, b) => b.breakdown.overallPercentage - a.breakdown.overallPercentage);
  }, [candidates, viewer, activePrompt.id]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8 pb-24 md:pb-10 space-y-6">
      <div className="border-b border-[#E4E4DF] pb-5 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#6B6A65]">Conversation Starters</p>
          <h1 className="font-display text-3xl font-semibold text-[#141413] mt-0.5">
            Icebreaker Studio
          </h1>
        </div>
        <p className="text-sm text-[#575652] max-w-md">
          Answer prompts about books, films, and everyday rituals, then reply to another adult’s answer with a recommendation.
        </p>
      </div>

      <div className="grid lg:grid-cols-12 gap-8 items-start">
        {/* Prompt Deck */}
        <div className="lg:col-span-5 bg-white border border-[#E4E4DF] rounded-2xl p-5 space-y-2">
          <p className="text-xs font-semibold text-[#6B6A65] px-2 pb-1">Select a Prompt</p>
          <div className="divide-y divide-[#F1F1EE]">
            {ICEBREAKER_PROMPTS.map((prompt) => {
              const answered = answers.some(
                (a) => a.questionId === prompt.id && a.answer.trim().length >= 2
              );
              const isSelected = prompt.id === activePrompt.id;
              return (
                <button
                  key={prompt.id}
                  type="button"
                  onClick={() => {
                    setSelectedPromptId(prompt.id);
                    setSavedNotice('');
                  }}
                  className={`w-full py-3 px-3 rounded-xl text-left transition-colors space-y-1 ${
                    isSelected ? 'bg-[#F8F8F6]' : 'hover:bg-[#FAF9F7]'
                  }`}
                >
                  <div className="flex items-center justify-between text-[11px] text-[#6B6A65]">
                    <span>{prompt.category}</span>
                    {answered && <span className="font-semibold text-[#9F1239]">Answered</span>}
                  </div>
                  <p className="text-sm font-medium text-[#141413] leading-snug">
                    {prompt.question}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Active Prompt Editor + Community Answers */}
        <div className="lg:col-span-7 space-y-6">
          <div className="bg-white border border-[#E4E4DF] rounded-2xl p-6 space-y-4">
            <div className="space-y-1">
              <p className="text-xs font-medium text-[#6B6A65]">{activePrompt.category} Icebreaker</p>
              <h2 className="font-display text-2xl font-semibold text-[#141413]">
                {activePrompt.question}
              </h2>
            </div>

            <textarea
              rows={3}
              maxLength={300}
              value={myAnswer}
              onChange={(e) => handleAnswerChange(e.target.value)}
              placeholder={activePrompt.placeholder}
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#D8D7D0] text-sm text-[#141413] focus:outline-none focus:ring-2 focus:ring-[#9F1239]/25"
            />

            <div className="flex items-center justify-between gap-4">
              <span className="text-xs text-[#6B6A65]">
                {savedNotice || 'Shown on your discovery profile'}
              </span>
              <button
                type="button"
                disabled={saving || myAnswer.trim().length < 2}
                onClick={handleSave}
                className="min-h-[44px] px-5 py-2 rounded-lg bg-[#9F1239] text-white text-sm font-semibold hover:bg-[#881337] disabled:opacity-45 transition-colors whitespace-nowrap"
              >
                {saving ? 'Saving...' : 'Save Answer'}
              </button>
            </div>
          </div>

          <div className="bg-white border border-[#E4E4DF] rounded-2xl p-6 space-y-4">
            <h3 className="font-display text-xl font-semibold text-[#141413]">
              How Compatible Adults Answered
            </h3>
            {memberResponses.length === 0 ? (
              <p className="text-sm text-[#6B6A65]">
                No community answers on this prompt yet — be the first to share yours above.
              </p>
            ) : (
              <div className="divide-y divide-[#F1F1EE]">
                {memberResponses.map(({ profile, answer, breakdown }) => (
                  <div key={profile.uid} className="py-4 first:pt-1 last:pb-1 space-y-3">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-lg overflow-hidden bg-[#EFECE6] shrink-0">
                          <ImageWithFallback
                            src={profile.photoUrl}
                            alt={profile.displayName}
                            nameFallback={profile.displayName[0]}
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div>
                          <p className="text-sm font-semibold text-[#141413]">
                            {profile.displayName}, {profile.age} · {profile.city}
                          </p>
                          <p className="text-xs text-[#6B6A65] tabular-nums">
                            {breakdown.overallPercentage}% Match
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setRecTarget(profile)}
                          className="min-h-[40px] px-3 py-1.5 rounded-lg border border-[#D8D7D0] text-xs font-medium text-[#141413] hover:bg-[#F8F8F6] inline-flex items-center gap-1.5 whitespace-nowrap"
                        >
                          <Gift className="w-3.5 h-3.5 text-[#9F1239]" />
                          <span>Recommend</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            onLikeCandidate(
                              profile,
                              breakdown.overallPercentage,
                              breakdown.highlights
                            )
                          }
                          className="min-h-[40px] px-3 py-1.5 rounded-lg bg-[#141413] text-white text-xs font-medium hover:bg-[#2C2B28] inline-flex items-center gap-1.5 whitespace-nowrap"
                        >
                          <Heart className="w-3.5 h-3.5" />
                          <span>Like</span>
                        </button>
                      </div>
                    </div>
                    <p className="text-sm text-[#292826] leading-relaxed">
                      “{answer?.answer}”
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {recTarget && (
        <RecommendationModal
          recipientName={recTarget.displayName}
          onClose={() => setRecTarget(null)}
          onSubmit={(payload) => onSendRecommendation(recTarget, payload)}
        />
      )}
    </div>
  );
}
