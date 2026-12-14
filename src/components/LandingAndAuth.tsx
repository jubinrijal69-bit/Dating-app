import { HERO_IMAGE_URL } from '../data/curatedProfiles';
import { ImageWithFallback } from './ImageWithFallback';

interface LandingAndAuthProps {
  onSignIn: () => Promise<void>;
  signingIn: boolean;
  authError: string;
}

export function LandingAndAuth({ onSignIn, signingIn, authError }: LandingAndAuthProps) {
  return (
    <div className="min-h-screen bg-[#F8F8F6] text-[#141413] flex flex-col">
      <header className="border-b border-[#E4E4DF] bg-[#F8F8F6]">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
          <a
            href="#top"
            className="font-display text-xl font-semibold tracking-tight text-[#141413] whitespace-nowrap shrink-0"
          >
            Folio &amp; Frame
          </a>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#575652]">
            <a href="#how-it-works" className="hover:text-[#141413] transition-colors whitespace-nowrap shrink-0">
              How It Matches
            </a>
            <a href="#recommendations" className="hover:text-[#141413] transition-colors whitespace-nowrap shrink-0">
              Recommendations
            </a>
            <a href="#icebreakers" className="hover:text-[#141413] transition-colors whitespace-nowrap shrink-0">
              Icebreakers
            </a>
            <a href="#safety" className="hover:text-[#141413] transition-colors whitespace-nowrap shrink-0">
              18+ Verification
            </a>
          </nav>

          <button
            type="button"
            onClick={onSignIn}
            disabled={signingIn}
            className="min-h-[44px] px-5 py-2 rounded-lg bg-[#9F1239] text-white text-sm font-medium hover:bg-[#881337] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0"
          >
            {signingIn ? 'Signing in...' : 'Continue with Google'}
          </button>
        </div>
      </header>

      <main id="top" className="flex-1">
        <section className="max-w-6xl mx-auto px-6 py-12 lg:py-16">
          <div className="grid lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-between space-y-8 py-2">
              <div className="space-y-5">
                <p className="text-xs font-medium text-[#6B6A65]">
                  Adults 18+ Only · Literary, Cinema &amp; Daily Life Dating
                </p>
                <h1 className="font-display text-4xl sm:text-5xl font-semibold tracking-tight leading-[1.08] text-[#141413] max-w-xl">
                  Meet someone by the stories you keep and the mornings you share.
                </h1>
                <p className="text-base text-[#4A4945] leading-relaxed max-w-lg">
                  Folio &amp; Frame pairs verified 18+ adults using a transparent compatibility score across your favorite books, movies, and everyday routines — starting every connection with thoughtful icebreakers and a personal recommendation.
                </p>
              </div>

              <div className="space-y-4">
                <div className="flex flex-wrap items-center gap-4">
                  <button
                    type="button"
                    onClick={onSignIn}
                    disabled={signingIn}
                    className="min-h-[48px] px-6 py-3 rounded-lg bg-[#9F1239] text-white text-sm font-semibold hover:bg-[#881337] disabled:opacity-60 transition-colors whitespace-nowrap"
                  >
                    {signingIn ? 'Connecting...' : 'Sign In with Google (18+)'}
                  </button>
                  <a
                    href="#how-it-works"
                    className="min-h-[48px] px-5 py-3 rounded-lg border border-[#D8D7D0] bg-white text-sm font-medium text-[#141413] hover:bg-[#F1F1EE] transition-colors inline-flex items-center whitespace-nowrap"
                  >
                    Explore Compatibility Engine
                  </a>
                </div>
                {authError && (
                  <p className="text-sm font-medium text-[#9F1239]" role="alert">
                    {authError}
                  </p>
                )}
                <p className="text-xs text-[#6B6A65]">
                  Strict age verification required before viewing or matching with any member profile.
                </p>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="h-full min-h-[320px] lg:min-h-[440px] rounded-2xl overflow-hidden border border-[#E4E4DF] bg-white">
                <ImageWithFallback
                  src={HERO_IMAGE_URL}
                  alt="Two adults sharing coffee and paperback books in a sunlit indie cinema cafe"
                  nameFallback="Folio & Frame"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>

          <div
            id="how-it-works"
            className="mt-14 pt-10 border-t border-[#E4E4DF] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8"
          >
            <div className="space-y-1.5">
              <p className="text-xs font-medium text-[#6B6A65]">01. Book Overlap · 35%</p>
              <h2 className="font-display text-xl font-semibold text-[#141413]">Shared Bookshelves</h2>
              <p className="text-sm text-[#575652] leading-relaxed">
                Compares your favorite titles and preferred literary genres to surface genuine reading chemistry.
              </p>
            </div>
            <div className="space-y-1.5">
              <p className="text-xs font-medium text-[#6B6A65]">02. Film Taste · 35%</p>
              <h2 className="font-display text-xl font-semibold text-[#141413]">Cinema &amp; Watchlists</h2>
              <p className="text-sm text-[#575652] leading-relaxed">
                Matches directors, rewatch comfort films, and favorite cinema moods with clear percentage scoring.
              </p>
            </div>
            <div id="recommendations" className="space-y-1.5">
              <p className="text-xs font-medium text-[#6B6A65]">03. Daily Rhythm · 30%</p>
              <h2 className="font-display text-xl font-semibold text-[#141413]">Everyday Habits</h2>
              <p className="text-sm text-[#575652] leading-relaxed">
                Scores sleep schedules, morning coffee or tea rituals, weekend pace, cooking style, and social energy.
              </p>
            </div>
            <div id="icebreakers" className="space-y-1.5">
              <p className="text-xs font-medium text-[#6B6A65]">04. Mutual Exchange</p>
              <h2 className="font-display text-xl font-semibold text-[#141413]">Icebreakers &amp; Picks</h2>
              <p className="text-sm text-[#575652] leading-relaxed">
                Answer story-led prompts and send each other curated book, movie, and daily-life recommendations.
              </p>
            </div>
          </div>
        </section>

        <section id="safety" className="border-t border-[#E4E4DF] bg-white">
          <div className="max-w-6xl mx-auto px-6 py-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <h3 className="font-display text-lg font-semibold text-[#141413]">
                Verified 18+ Community Policy
              </h3>
              <p className="text-sm text-[#575652]">
                Every member completes a mandatory date-of-birth check upon sign-up. Profiles under 18 are strictly blocked from joining, browsing, or matching.
              </p>
            </div>
            <button
              type="button"
              onClick={onSignIn}
              disabled={signingIn}
              className="min-h-[44px] px-5 py-2.5 rounded-lg bg-[#141413] text-white text-sm font-medium hover:bg-[#2C2B28] transition-colors whitespace-nowrap shrink-0"
            >
              Verify Age &amp; Join
            </button>
          </div>
        </section>
      </main>
    </div>
  );
}
