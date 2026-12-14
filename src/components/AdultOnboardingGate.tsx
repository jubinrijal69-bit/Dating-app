import { useState } from 'react';
import { Plus, ShieldCheck, X } from 'lucide-react';
import {
  BOOK_GENRE_OPTIONS,
  DAILY_HABIT_OPTIONS,
  ICEBREAKER_PROMPTS,
  MOVIE_GENRE_OPTIONS,
  POPULAR_BOOKS,
  POPULAR_MOVIES,
} from '../data/catalog';
import { verifyAdultAge } from '../lib/ageGate';
import type {
  DailyHabits,
  DatingProfile,
  GenderIdentity,
  IcebreakerAnswer,
  LookingForPreference,
} from '../types/dating';

interface AdultOnboardingGateProps {
  uid: string;
  email: string;
  defaultDisplayName: string;
  defaultPhotoUrl: string;
  existingProfile?: DatingProfile | null;
  existingBirthDate?: string | null;
  onSave: (payload: {
    birthDate: string;
    profile: Omit<DatingProfile, 'uid' | 'createdAt' | 'updatedAt'>;
  }) => Promise<void>;
  onSignOut?: () => void;
  mode: 'onboarding' | 'edit';
}

const DEFAULT_HABITS: DailyHabits = {
  sleepSchedule: 'Early bird',
  coffeeOrTea: 'Pour-over coffee',
  weekendVibe: 'Bookstore & gallery stroll',
  socialBattery: 'Intimate 1-on-1s',
  cookingStyle: 'Baking & slow mornings',
  readingPace: 'Daily 30-min reader',
};

export function AdultOnboardingGate({
  email,
  defaultDisplayName,
  defaultPhotoUrl,
  existingProfile,
  existingBirthDate,
  onSave,
  onSignOut,
  mode,
}: AdultOnboardingGateProps) {
  const [birthDate, setBirthDate] = useState(existingBirthDate || '');
  const [adultCheckbox, setAdultCheckbox] = useState(Boolean(existingProfile?.isAdultConfirmed));
  const [displayName, setDisplayName] = useState(
    existingProfile?.displayName || defaultDisplayName || ''
  );
  const [city, setCity] = useState(existingProfile?.city || 'Seattle');
  const [gender, setGender] = useState<GenderIdentity>(existingProfile?.gender || 'prefer-not-to-say');
  const [lookingFor, setLookingFor] = useState<LookingForPreference>(
    existingProfile?.lookingFor || 'everyone'
  );
  const [bio, setBio] = useState(
    existingProfile?.bio ||
      'Curious reader and weekend cinema regular looking to trade recommendations and slow Sunday mornings.'
  );
  const [favoriteBooks, setFavoriteBooks] = useState<string[]>(
    existingProfile?.favoriteBooks?.length
      ? existingProfile.favoriteBooks
      : ['Piranesi', 'Normal People']
  );
  const [customBook, setCustomBook] = useState('');
  const [bookGenres, setBookGenres] = useState<string[]>(
    existingProfile?.bookGenres?.length
      ? existingProfile.bookGenres
      : ['Literary Fiction', 'Magical Realism']
  );
  const [favoriteMovies, setFavoriteMovies] = useState<string[]>(
    existingProfile?.favoriteMovies?.length
      ? existingProfile.favoriteMovies
      : ['Before Sunrise', 'Past Lives']
  );
  const [customMovie, setCustomMovie] = useState('');
  const [movieGenres, setMovieGenres] = useState<string[]>(
    existingProfile?.movieGenres?.length
      ? existingProfile.movieGenres
      : ['Romantic Indie', 'Arthouse Drama']
  );
  const [dailyHabits, setDailyHabits] = useState<DailyHabits>(
    existingProfile?.dailyHabits || DEFAULT_HABITS
  );
  const [icebreakers, setIcebreakers] = useState<IcebreakerAnswer[]>(
    existingProfile?.icebreakers?.length
      ? existingProfile.icebreakers
      : [
          {
            questionId: ICEBREAKER_PROMPTS[0].id,
            question: ICEBREAKER_PROMPTS[0].question,
            answer: 'Piranesi — the quiet halls stayed with me for days.',
          },
          {
            questionId: ICEBREAKER_PROMPTS[1].id,
            question: ICEBREAKER_PROMPTS[1].question,
            answer: 'Before Sunrise, especially for the long walk across the city.',
          },
        ]
  );

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const ageCheck = verifyAdultAge(birthDate);

  function toggleItem(list: string[], setList: (next: string[]) => void, item: string, max: number) {
    if (list.includes(item)) {
      setList(list.filter((i) => i !== item));
    } else if (list.length < max) {
      setList([...list, item]);
    }
  }

  function addCustomBook() {
    const clean = customBook.trim();
    if (!clean || favoriteBooks.includes(clean) || favoriteBooks.length >= 10) return;
    setFavoriteBooks([...favoriteBooks, clean]);
    setCustomBook('');
  }

  function addCustomMovie() {
    const clean = customMovie.trim();
    if (!clean || favoriteMovies.includes(clean) || favoriteMovies.length >= 10) return;
    setFavoriteMovies([...favoriteMovies, clean]);
    setCustomMovie('');
  }

  function updateIcebreakerAnswer(promptId: string, question: string, answer: string) {
    const existingIdx = icebreakers.findIndex((ib) => ib.questionId === promptId);
    if (existingIdx >= 0) {
      const next = [...icebreakers];
      next[existingIdx] = { questionId: promptId, question, answer };
      setIcebreakers(next);
    } else if (icebreakers.length < 6) {
      setIcebreakers([...icebreakers, { questionId: promptId, question, answer }]);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');

    if (!ageCheck.valid) {
      setError(ageCheck.reason || 'You must be 18 or older to join.');
      return;
    }
    if (!adultCheckbox) {
      setError('Please check the 18+ age confirmation box to continue.');
      return;
    }
    if (displayName.trim().length < 2) {
      setError('Please enter a display name (at least 2 characters).');
      return;
    }
    if (city.trim().length < 2) {
      setError('Please enter your city.');
      return;
    }
    if (bio.trim().length < 10) {
      setError('Please write a short bio (at least 10 characters).');
      return;
    }
    if (favoriteBooks.length === 0 || favoriteMovies.length === 0) {
      setError('Please select at least 1 favorite book and 1 favorite movie for compatibility scoring.');
      return;
    }

    const filledIcebreakers = icebreakers.filter((ib) => ib.answer.trim().length >= 2);
    if (filledIcebreakers.length === 0) {
      setError('Please answer at least 1 icebreaker question.');
      return;
    }

    setSaving(true);
    try {
      await onSave({
        birthDate,
        profile: {
          displayName: displayName.trim(),
          age: ageCheck.age,
          city: city.trim(),
          gender,
          lookingFor,
          bio: bio.trim(),
          photoUrl: existingProfile?.photoUrl || defaultPhotoUrl || '',
          favoriteBooks,
          bookGenres,
          favoriteMovies,
          movieGenres,
          dailyHabits,
          icebreakers: filledIcebreakers,
          isAdultConfirmed: true,
        },
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save profile.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className={mode === 'onboarding' ? 'min-h-screen bg-[#F8F8F6] py-10 px-4 sm:px-6' : ''}>
      <div className="max-w-4xl mx-auto bg-white border border-[#E4E4DF] rounded-2xl p-6 sm:p-10 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b border-[#E4E4DF] pb-6">
          <div className="space-y-1.5">
            <p className="text-xs font-medium text-[#6B6A65]">
              {mode === 'onboarding' ? 'Step 1 of 1 · Verified 18+ Membership' : 'Your Profile & Compatibility Inputs'}
            </p>
            <h1 className="font-display text-3xl font-semibold text-[#141413]">
              {mode === 'onboarding'
                ? 'Verify your age & build your taste profile'
                : 'Update your books, films & daily rhythm'}
            </h1>
            <p className="text-sm text-[#575652]">
              Signed in as {email}. Your favorite books, movies, and daily habits power every compatibility percentage you see.
            </p>
          </div>
          {mode === 'onboarding' && onSignOut && (
            <button
              type="button"
              onClick={onSignOut}
              className="min-h-[44px] px-4 py-2 rounded-lg border border-[#D8D7D0] text-sm font-medium text-[#353431] hover:bg-[#F8F8F6] transition-colors whitespace-nowrap shrink-0"
            >
              Sign Out
            </button>
          )}
        </div>

        <form onSubmit={handleSubmit} className="space-y-8">
          {/* Strict 18+ Age Verification Gate */}
          <section className="p-5 sm:p-6 rounded-xl bg-[#F8F8F6] border border-[#E4E4DF] space-y-4">
            <div className="flex items-center gap-2.5">
              <ShieldCheck className="w-5 h-5 text-[#9F1239] shrink-0" />
              <h2 className="font-display text-lg font-semibold text-[#141413]">
                18+ Adult Verification Gate
              </h2>
            </div>

            <div className="grid sm:grid-cols-2 gap-4 items-end">
              <div>
                <label htmlFor="dob-input" className="block text-xs font-semibold text-[#575652] mb-1.5">
                  Date of Birth (private — only your age is shown)
                </label>
                <input
                  id="dob-input"
                  type="date"
                  value={birthDate}
                  onChange={(e) => setBirthDate(e.target.value)}
                  max={new Date().toISOString().split('T')[0]}
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-lg border border-[#D8D7D0] bg-white text-sm text-[#141413] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#9F1239]/30 focus:border-[#9F1239]"
                  required
                />
              </div>

              <div className="min-h-[44px] flex items-center">
                {birthDate ? (
                  ageCheck.valid ? (
                    <p className="text-sm font-medium text-[#141413] tabular-nums">
                      Verified age: {ageCheck.age} years old (Eligible)
                    </p>
                  ) : (
                    <p className="text-sm font-semibold text-[#9F1239]" role="alert">
                      {ageCheck.reason}
                    </p>
                  )
                ) : (
                  <p className="text-xs text-[#6B6A65]">
                    Must be 18 or older to browse or match with adults.
                  </p>
                )}
              </div>
            </div>

            <label className="flex items-start gap-3 cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={adultCheckbox}
                onChange={(e) => setAdultCheckbox(e.target.checked)}
                className="mt-1 h-4 w-4 rounded border-[#D8D7D0] accent-[#9F1239]"
              />
              <span className="text-sm text-[#353431]">
                I confirm that I am at least 18 years of age and agree to interact respectfully within an adults-only dating community.
              </span>
            </label>
          </section>

          {/* Identity & Basics */}
          <section className="space-y-4">
            <h2 className="font-display text-xl font-semibold text-[#141413]">About You</h2>
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="profile-name" className="block text-xs font-semibold text-[#575652] mb-1.5">
                  Display Name
                </label>
                <input
                  id="profile-name"
                  type="text"
                  maxLength={60}
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-lg border border-[#D8D7D0] text-sm text-[#141413]"
                  required
                />
              </div>
              <div>
                <label htmlFor="profile-city" className="block text-xs font-semibold text-[#575652] mb-1.5">
                  City
                </label>
                <input
                  id="profile-city"
                  type="text"
                  maxLength={80}
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-lg border border-[#D8D7D0] text-sm text-[#141413]"
                  required
                />
              </div>
              <div>
                <label htmlFor="profile-gender" className="block text-xs font-semibold text-[#575652] mb-1.5">
                  I am
                </label>
                <select
                  id="profile-gender"
                  value={gender}
                  onChange={(e) => setGender(e.target.value as GenderIdentity)}
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-lg border border-[#D8D7D0] bg-white text-sm text-[#141413]"
                >
                  <option value="woman">Woman</option>
                  <option value="man">Man</option>
                  <option value="non-binary">Non-binary</option>
                  <option value="prefer-not-to-say">Prefer not to say</option>
                </select>
              </div>
              <div>
                <label htmlFor="profile-looking" className="block text-xs font-semibold text-[#575652] mb-1.5">
                  Looking to date (18+)
                </label>
                <select
                  id="profile-looking"
                  value={lookingFor}
                  onChange={(e) => setLookingFor(e.target.value as LookingForPreference)}
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-lg border border-[#D8D7D0] bg-white text-sm text-[#141413]"
                >
                  <option value="everyone">Everyone</option>
                  <option value="women">Women</option>
                  <option value="men">Men</option>
                </select>
              </div>
            </div>
            <div>
              <label htmlFor="profile-bio" className="block text-xs font-semibold text-[#575652] mb-1.5">
                Short Bio
              </label>
              <textarea
                id="profile-bio"
                rows={3}
                maxLength={400}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#D8D7D0] text-sm text-[#141413]"
                required
              />
            </div>
          </section>

          {/* Books */}
          <section className="space-y-4 pt-4 border-t border-[#E4E4DF]">
            <div className="flex items-baseline justify-between">
              <h2 className="font-display text-xl font-semibold text-[#141413]">
                Favorite Books &amp; Genres
              </h2>
              <span className="text-xs text-[#6B6A65] tabular-nums">
                {favoriteBooks.length}/10 titles selected
              </span>
            </div>

            <div className="flex flex-wrap gap-2">
              {POPULAR_BOOKS.map((book) => {
                const selected = favoriteBooks.includes(book);
                return (
                  <button
                    key={book}
                    type="button"
                    onClick={() => toggleItem(favoriteBooks, setFavoriteBooks, book, 10)}
                    className={`min-h-[40px] px-3.5 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                      selected
                        ? 'bg-[#141413] text-white border-[#141413]'
                        : 'bg-white text-[#353431] border-[#E4E4DF] hover:border-[#A1A09A]'
                    }`}
                  >
                    {book}
                  </button>
                );
              })}
            </div>

            <div className="flex gap-2">
              <input
                type="text"
                maxLength={120}
                value={customBook}
                onChange={(e) => setCustomBook(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addCustomBook();
                  }
                }}
                placeholder="Add another favorite book title..."
                className="flex-1 min-h-[44px] px-3.5 py-2 rounded-lg border border-[#D8D7D0] text-sm"
              />
              <button
                type="button"
                onClick={addCustomBook}
                className="min-h-[44px] px-4 py-2 rounded-lg border border-[#D8D7D0] text-sm font-medium text-[#141413] hover:bg-[#F8F8F6] inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                <Plus className="w-4 h-4" />
                <span>Add</span>
              </button>
            </div>

            {favoriteBooks.some((b) => !POPULAR_BOOKS.includes(b)) && (
              <div className="flex flex-wrap gap-2">
                {favoriteBooks
                  .filter((b) => !POPULAR_BOOKS.includes(b))
                  .map((custom) => (
                    <button
                      key={custom}
                      type="button"
                      onClick={() => toggleItem(favoriteBooks, setFavoriteBooks, custom, 10)}
                      className="min-h-[36px] px-3 py-1 rounded-lg bg-[#9F1239] text-white text-xs font-medium inline-flex items-center gap-1.5"
                    >
                      <span>{custom}</span>
                      <X className="w-3.5 h-3.5" />
                    </button>
                  ))}
              </div>
            )}

            <div>
              <p className="text-xs font-semibold text-[#575652] mb-2">Literary Genres (up to 8)</p>
              <div className="flex flex-wrap gap-2">
                {BOOK_GENRE_OPTIONS.map((genre) => {
                  const selected = bookGenres.includes(genre);
                  return (
                    <button
                      key={genre}
                      type="button"
                      onClick={() => toggleItem(bookGenres, setBookGenres, genre, 8)}
                      className={`min-h-[40px] px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                        selected
                          ? 'bg-[#9F1239] text-white border-[#9F1239]'
                          : 'bg-[#F8F8F6] text-[#353431] border-[#E4E4DF] hover:border-[#A1A09A]'
                      }`}
                    >
                      {genre}
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          {/* Movies */}
          <section className="space-y-4 pt-4 border-t border-[#E4E4DF]">
            <div className="flex items-baseline justify-between">
              <h2 className="font-display text-xl font-semibold text-[#141413]">
                Favorite Movies &amp; Cinema Moods
              </h2>
              <span className="text-xs text-[#6B6A65] tabular-nums">
                {favoriteMovies.length}/10 titles selected
              </span>
            </div>

            <div className="flex flex-wrap gap-2">
              {POPULAR_MOVIES.map((movie) => {
                const selected = favoriteMovies.includes(movie);
                return (
                  <button
                    key={movie}
                    type="button"
                    onClick={() => toggleItem(favoriteMovies, setFavoriteMovies, movie, 10)}
                    className={`min-h-[40px] px-3.5 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                      selected
                        ? 'bg-[#141413] text-white border-[#141413]'
                        : 'bg-white text-[#353431] border-[#E4E4DF] hover:border-[#A1A09A]'
                    }`}
                  >
                    {movie}
                  </button>
                );
              })}
            </div>

            <div className="flex gap-2">
              <input
                type="text"
                maxLength={120}
                value={customMovie}
                onChange={(e) => setCustomMovie(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addCustomMovie();
                  }
                }}
                placeholder="Add another favorite film..."
                className="flex-1 min-h-[44px] px-3.5 py-2 rounded-lg border border-[#D8D7D0] text-sm"
              />
              <button
                type="button"
                onClick={addCustomMovie}
                className="min-h-[44px] px-4 py-2 rounded-lg border border-[#D8D7D0] text-sm font-medium text-[#141413] hover:bg-[#F8F8F6] inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                <Plus className="w-4 h-4" />
                <span>Add</span>
              </button>
            </div>

            {favoriteMovies.some((m) => !POPULAR_MOVIES.includes(m)) && (
              <div className="flex flex-wrap gap-2">
                {favoriteMovies
                  .filter((m) => !POPULAR_MOVIES.includes(m))
                  .map((custom) => (
                    <button
                      key={custom}
                      type="button"
                      onClick={() => toggleItem(favoriteMovies, setFavoriteMovies, custom, 10)}
                      className="min-h-[36px] px-3 py-1 rounded-lg bg-[#9F1239] text-white text-xs font-medium inline-flex items-center gap-1.5"
                    >
                      <span>{custom}</span>
                      <X className="w-3.5 h-3.5" />
                    </button>
                  ))}
              </div>
            )}

            <div>
              <p className="text-xs font-semibold text-[#575652] mb-2">Cinema Genres (up to 8)</p>
              <div className="flex flex-wrap gap-2">
                {MOVIE_GENRE_OPTIONS.map((genre) => {
                  const selected = movieGenres.includes(genre);
                  return (
                    <button
                      key={genre}
                      type="button"
                      onClick={() => toggleItem(movieGenres, setMovieGenres, genre, 8)}
                      className={`min-h-[40px] px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                        selected
                          ? 'bg-[#9F1239] text-white border-[#9F1239]'
                          : 'bg-[#F8F8F6] text-[#353431] border-[#E4E4DF] hover:border-[#A1A09A]'
                      }`}
                    >
                      {genre}
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          {/* Daily Life Habits */}
          <section className="space-y-4 pt-4 border-t border-[#E4E4DF]">
            <h2 className="font-display text-xl font-semibold text-[#141413]">Daily Life Habits</h2>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {(
                [
                  ['sleepSchedule', 'Sleep Rhythm'],
                  ['coffeeOrTea', 'Morning Ritual'],
                  ['weekendVibe', 'Weekend Pace'],
                  ['socialBattery', 'Social Energy'],
                  ['cookingStyle', 'Kitchen & Dining'],
                  ['readingPace', 'Reading Habit'],
                ] as [keyof DailyHabits, string][]
              ).map(([key, label]) => (
                <div key={key}>
                  <label htmlFor={`habit-${key}`} className="block text-xs font-semibold text-[#575652] mb-1.5">
                    {label}
                  </label>
                  <select
                    id={`habit-${key}`}
                    value={dailyHabits[key]}
                    onChange={(e) =>
                      setDailyHabits({ ...dailyHabits, [key]: e.target.value })
                    }
                    className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-[#D8D7D0] bg-white text-sm text-[#141413]"
                  >
                    {DAILY_HABIT_OPTIONS[key].map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>
              ))}
            </div>
          </section>

          {/* Icebreaker Questions */}
          <section className="space-y-4 pt-4 border-t border-[#E4E4DF]">
            <div>
              <h2 className="font-display text-xl font-semibold text-[#141413]">
                Icebreaker Answers
              </h2>
              <p className="text-xs text-[#6B6A65] mt-0.5">
                Answer at least one prompt below so matches have an easy place to begin a real conversation.
              </p>
            </div>
            <div className="space-y-4">
              {ICEBREAKER_PROMPTS.slice(0, 3).map((prompt) => {
                const current = icebreakers.find((ib) => ib.questionId === prompt.id)?.answer || '';
                return (
                  <div key={prompt.id} className="space-y-1.5">
                    <label htmlFor={prompt.id} className="block text-sm font-medium text-[#141413]">
                      <span className="text-xs text-[#6B6A65] mr-2">{prompt.category} ·</span>
                      {prompt.question}
                    </label>
                    <input
                      id={prompt.id}
                      type="text"
                      maxLength={300}
                      value={current}
                      onChange={(e) =>
                        updateIcebreakerAnswer(prompt.id, prompt.question, e.target.value)
                      }
                      placeholder={prompt.placeholder}
                      className="w-full min-h-[44px] px-3.5 py-2 rounded-lg border border-[#D8D7D0] text-sm text-[#141413]"
                    />
                  </div>
                );
              })}
            </div>
          </section>

          {error && (
            <p className="text-sm font-medium text-[#9F1239]" role="alert">
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-4 pt-4 border-t border-[#E4E4DF]">
            <button
              type="submit"
              disabled={saving || !ageCheck.valid || !adultCheckbox}
              className="min-h-[48px] px-7 py-3 rounded-lg bg-[#9F1239] text-white text-sm font-semibold hover:bg-[#881337] disabled:opacity-45 transition-colors whitespace-nowrap"
            >
              {saving
                ? 'Saving Profile...'
                : mode === 'onboarding'
                  ? 'Confirm 18+ & Enter Folio & Frame'
                  : 'Save Profile Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
