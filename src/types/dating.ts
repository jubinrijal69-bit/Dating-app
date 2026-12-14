export type GenderIdentity = 'woman' | 'man' | 'non-binary' | 'prefer-not-to-say';
export type LookingForPreference = 'women' | 'men' | 'everyone';

export interface DailyHabits {
  sleepSchedule: string;
  coffeeOrTea: string;
  weekendVibe: string;
  socialBattery: string;
  cookingStyle: string;
  readingPace: string;
}

export interface IcebreakerAnswer {
  questionId: string;
  question: string;
  answer: string;
}

export interface CuratedOffer {
  id: string;
  category: 'book' | 'movie' | 'daily_life';
  title: string;
  creatorOrContext: string;
  note: string;
}

export interface DatingProfile {
  uid: string;
  displayName: string;
  age: number;
  city: string;
  gender: GenderIdentity;
  lookingFor: LookingForPreference;
  bio: string;
  photoUrl: string;
  favoriteBooks: string[];
  bookGenres: string[];
  favoriteMovies: string[];
  movieGenres: string[];
  dailyHabits: DailyHabits;
  icebreakers: IcebreakerAnswer[];
  isAdultConfirmed: boolean;
  isDemoProfile?: boolean;
  curatedRecommendations?: CuratedOffer[];
  curatedGreeting?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface HabitAlignment {
  key: keyof DailyHabits;
  label: string;
  viewerValue: string;
  candidateValue: string;
  matchType: 'exact' | 'complementary' | 'distinct';
}

export interface CompatibilityBreakdown {
  overallPercentage: number;
  booksScore: number;
  moviesScore: number;
  dailyLifeScore: number;
  sharedBooks: string[];
  sharedBookGenres: string[];
  sharedMovies: string[];
  sharedMovieGenres: string[];
  habitAlignments: HabitAlignment[];
  highlights: string[];
}

export interface SwipeRecord {
  id?: string;
  fromUid: string;
  toUid: string;
  decision: 'like' | 'pass';
  compatibilityScore: number;
  createdAt?: unknown;
}

export interface MatchRecord {
  matchId: string;
  userA: string;
  userB: string;
  compatibilityScore: number;
  sharedHighlights: string[];
  createdAt?: unknown;
  lastMessageAt?: unknown;
}

export interface RecommendationItem {
  id: string;
  fromUid: string;
  toUid: string;
  category: 'book' | 'movie' | 'daily_life';
  title: string;
  creatorOrContext: string;
  note: string;
  status: 'sent' | 'saved' | 'loved';
  createdAt?: unknown;
  updatedAt?: unknown;
  isCurated?: boolean;
}

export interface ChatMessage {
  id: string;
  senderId: string;
  text: string;
  contextTag: string;
  createdAt?: unknown;
}
