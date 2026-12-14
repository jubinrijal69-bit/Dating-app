import type {
  CompatibilityBreakdown,
  DailyHabits,
  DatingProfile,
  HabitAlignment,
} from '../types/dating';

const WEIGHTS = {
  books: 0.35,
  movies: 0.35,
  dailyLife: 0.3,
} as const;

const HABIT_LABELS: Record<keyof DailyHabits, string> = {
  sleepSchedule: 'Sleep Rhythm',
  coffeeOrTea: 'Morning Ritual',
  weekendVibe: 'Weekend Pace',
  socialBattery: 'Social Energy',
  cookingStyle: 'Kitchen & Dining',
  readingPace: 'Reading Habit',
};

const COMPLEMENTARY_PAIRS: Record<keyof DailyHabits, [string, string][]> = {
  sleepSchedule: [
    ['Early bird', 'Flexible rhythm'],
    ['Night owl', 'Flexible rhythm'],
  ],
  coffeeOrTea: [
    ['Pour-over coffee', 'Espresso daily'],
    ['Loose-leaf tea', 'Matcha ritual'],
    ['Pour-over coffee', 'Matcha ritual'],
  ],
  weekendVibe: [
    ['Bookstore & gallery stroll', 'Matinee cinema & walk'],
    ['Farmers market & cooking', 'Bookstore & gallery stroll'],
    ['Matinee cinema & walk', 'Quiet reading at home'],
  ],
  socialBattery: [
    ['Intimate 1-on-1s', 'Balanced introvert-extrovert'],
    ['Small dinner parties', 'Balanced introvert-extrovert'],
  ],
  cookingStyle: [
    ['Experimental home chef', 'Baking & slow mornings'],
    ['Sunday meal prep', 'Experimental home chef'],
    ['Takeout & shared wine', 'Small dinner parties'],
  ],
  readingPace: [
    ['Daily 30-min reader', 'Slow annotator'],
    ['Weekend binge reader', 'Daily 30-min reader'],
    ['Audiobooks on walks', 'Daily 30-min reader'],
  ],
};

function normalize(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, ' ');
}

function findExactSharedItems(a: string[], b: string[]): string[] {
  const bMap = new Map<string, string>();
  for (const item of b) {
    const key = normalize(item);
    if (key) bMap.set(key, item.trim());
  }

  const shared: string[] = [];
  const seen = new Set<string>();
  for (const item of a) {
    const key = normalize(item);
    if (key && bMap.has(key) && !seen.has(key)) {
      seen.add(key);
      shared.push(item.trim());
    }
  }
  return shared;
}

function computeTasteScore(
  titlesA: string[],
  titlesB: string[],
  genresA: string[],
  genresB: string[]
): { score: number; sharedTitles: string[]; sharedGenres: string[] } {
  const sharedTitles = findExactSharedItems(titlesA, titlesB);
  const sharedGenres = findExactSharedItems(genresA, genresB);

  const uniqueTitlesCount = Math.max(
    1,
    new Set([...titlesA.map(normalize), ...titlesB.map(normalize)].filter(Boolean)).size
  );
  const uniqueGenresCount = Math.max(
    1,
    new Set([...genresA.map(normalize), ...genresB.map(normalize)].filter(Boolean)).size
  );

  const titleJaccard = sharedTitles.length / uniqueTitlesCount;
  const titleOverlapBonus = Math.min(1, sharedTitles.length / 2.2);
  const titleComponent = 0.45 * titleJaccard + 0.55 * titleOverlapBonus;

  const genreJaccard = sharedGenres.length / uniqueGenresCount;
  const genreOverlapBonus = Math.min(1, sharedGenres.length / 2.5);
  const genreComponent = 0.5 * genreJaccard + 0.5 * genreOverlapBonus;

  // Calibrate to human-readable 28..99 range so shared taste reads intuitively
  const raw = titleComponent * 0.6 + genreComponent * 0.4;
  const calibrated = Math.round(28 + raw * 71);

  return {
    score: Math.max(20, Math.min(99, calibrated)),
    sharedTitles,
    sharedGenres,
  };
}

function isComplementaryHabit(key: keyof DailyHabits, a: string, b: string): boolean {
  const normA = normalize(a);
  const normB = normalize(b);
  const pairs = COMPLEMENTARY_PAIRS[key] || [];
  return pairs.some(([left, right]) => {
    const nL = normalize(left);
    const nR = normalize(right);
    return (normA === nL && normB === nR) || (normA === nR && normB === nL);
  });
}

function computeDailyLifeScore(
  habitsA: DailyHabits,
  habitsB: DailyHabits
): { score: number; alignments: HabitAlignment[] } {
  const keys = Object.keys(HABIT_LABELS) as (keyof DailyHabits)[];
  let totalPoints = 0;
  const alignments: HabitAlignment[] = [];

  for (const key of keys) {
    const valA = habitsA[key] || '';
    const valB = habitsB[key] || '';
    const normA = normalize(valA);
    const normB = normalize(valB);

    let matchType: HabitAlignment['matchType'] = 'distinct';
    if (normA && normA === normB) {
      totalPoints += 1;
      matchType = 'exact';
    } else if (normA && normB && isComplementaryHabit(key, valA, valB)) {
      totalPoints += 0.68;
      matchType = 'complementary';
    } else {
      totalPoints += 0.24;
    }

    alignments.push({
      key,
      label: HABIT_LABELS[key],
      viewerValue: valA,
      candidateValue: valB,
      matchType,
    });
  }

  const ratio = totalPoints / keys.length;
  const score = Math.round(Math.max(24, Math.min(99, ratio * 100)));
  return { score, alignments };
}

export function calculateCompatibility(
  viewer: DatingProfile,
  candidate: DatingProfile
): CompatibilityBreakdown {
  const bookResult = computeTasteScore(
    viewer.favoriteBooks,
    candidate.favoriteBooks,
    viewer.bookGenres,
    candidate.bookGenres
  );

  const movieResult = computeTasteScore(
    viewer.favoriteMovies,
    candidate.favoriteMovies,
    viewer.movieGenres,
    candidate.movieGenres
  );

  const habitResult = computeDailyLifeScore(viewer.dailyHabits, candidate.dailyHabits);

  const weighted =
    bookResult.score * WEIGHTS.books +
    movieResult.score * WEIGHTS.movies +
    habitResult.score * WEIGHTS.dailyLife;

  const overallPercentage = Math.max(25, Math.min(99, Math.round(weighted)));

  const highlights: string[] = [];
  if (bookResult.sharedTitles.length > 0) {
    highlights.push(`Both love ${bookResult.sharedTitles.slice(0, 2).join(' & ')}`);
  } else if (bookResult.sharedGenres.length > 0) {
    highlights.push(`Shared literary taste in ${bookResult.sharedGenres.slice(0, 2).join(' & ')}`);
  }

  if (movieResult.sharedTitles.length > 0) {
    highlights.push(`Both rewatch ${movieResult.sharedTitles.slice(0, 2).join(' & ')}`);
  } else if (movieResult.sharedGenres.length > 0) {
    highlights.push(`Drawn to ${movieResult.sharedGenres.slice(0, 2).join(' & ')} cinema`);
  }

  const exactHabits = habitResult.alignments.filter((h) => h.matchType === 'exact');
  if (exactHabits.length > 0) {
    highlights.push(`Aligned daily rhythm: ${exactHabits[0].viewerValue}`);
  } else {
    const compHabits = habitResult.alignments.filter((h) => h.matchType === 'complementary');
    if (compHabits.length > 0) {
      highlights.push(`Complementary ${compHabits[0].label.toLowerCase()}`);
    }
  }

  return {
    overallPercentage,
    booksScore: bookResult.score,
    moviesScore: movieResult.score,
    dailyLifeScore: habitResult.score,
    sharedBooks: bookResult.sharedTitles,
    sharedBookGenres: bookResult.sharedGenres,
    sharedMovies: movieResult.sharedTitles,
    sharedMovieGenres: movieResult.sharedGenres,
    habitAlignments: habitResult.alignments,
    highlights: highlights.slice(0, 4),
  };
}

export function matchesDiscoveryPreferences(
  viewer: DatingProfile,
  candidate: DatingProfile,
  minAge = 18,
  maxAge = 99
): boolean {
  if (candidate.uid === viewer.uid) return false;
  if (!candidate.isAdultConfirmed || candidate.age < 18) return false;
  if (candidate.age < Math.max(18, minAge) || candidate.age > maxAge) return false;

  const viewerAcceptsCandidate =
    viewer.lookingFor === 'everyone' ||
    (viewer.lookingFor === 'women' && candidate.gender === 'woman') ||
    (viewer.lookingFor === 'men' && candidate.gender === 'man');

  const candidateAcceptsViewer =
    candidate.lookingFor === 'everyone' ||
    (candidate.lookingFor === 'women' && viewer.gender === 'woman') ||
    (candidate.lookingFor === 'men' && viewer.gender === 'man');

  return viewerAcceptsCandidate && candidateAcceptsViewer;
}
