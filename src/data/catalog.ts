import type { DailyHabits } from '../types/dating';

export const BOOK_GENRE_OPTIONS = [
  'Literary Fiction',
  'Speculative & Sci-Fi',
  'Magical Realism',
  'Memoir & Essays',
  'Mystery & Noir',
  'Historical Fiction',
  'Nature & Science',
  'Poetry',
];

export const MOVIE_GENRE_OPTIONS = [
  'Arthouse Drama',
  'Romantic Indie',
  'Sci-Fi & Neo-Noir',
  'World Cinema',
  'Dry Comedy',
  'Psychological Thriller',
  'Documentary',
  'Animated Classics',
];

export const POPULAR_BOOKS = [
  'Normal People',
  'Piranesi',
  'The Secret History',
  'Crying in H Mart',
  'Tomorrow, and Tomorrow, and Tomorrow',
  'The Overstory',
  'Norwegian Wood',
  'Klara and the Sun',
  'The Paper Palace',
  'Pachinko',
  'The Shadow of the Wind',
  'Braiding Sweetgrass',
  'The Hidden Life of Trees',
  'Dune',
];

export const POPULAR_MOVIES = [
  'Before Sunrise',
  'Past Lives',
  'In the Mood for Love',
  'Portrait of a Lady on Fire',
  'Arrival',
  'Parasite',
  'Aftersun',
  'Amélie',
  'Paris, Texas',
  'The Grand Budapest Hotel',
  'Everything Everywhere All at Once',
  'Blade Runner 2049',
  'Little Women',
  'La Chimera',
];

export const DAILY_HABIT_OPTIONS: Record<keyof DailyHabits, string[]> = {
  sleepSchedule: ['Early bird', 'Night owl', 'Flexible rhythm'],
  coffeeOrTea: ['Pour-over coffee', 'Espresso daily', 'Loose-leaf tea', 'Matcha ritual'],
  weekendVibe: [
    'Bookstore & gallery stroll',
    'Farmers market & cooking',
    'Matinee cinema & walk',
    'Quiet reading at home',
  ],
  socialBattery: ['Intimate 1-on-1s', 'Small dinner parties', 'Balanced introvert-extrovert'],
  cookingStyle: [
    'Experimental home chef',
    'Sunday meal prep',
    'Baking & slow mornings',
    'Takeout & shared wine',
  ],
  readingPace: [
    'Daily 30-min reader',
    'Weekend binge reader',
    'Slow annotator',
    'Audiobooks on walks',
  ],
};

export interface IcebreakerPrompt {
  id: string;
  category: 'Books' | 'Cinema' | 'Daily Life';
  question: string;
  placeholder: string;
}

export const ICEBREAKER_PROMPTS: IcebreakerPrompt[] = [
  {
    id: 'ib_book_rain',
    category: 'Books',
    question: 'Which book made you sit in silence for ten minutes after the final page?',
    placeholder: 'e.g., Piranesi — I kept rereading the last chapter on the train.',
  },
  {
    id: 'ib_movie_rewatch',
    category: 'Cinema',
    question: 'What movie can you rewatch on any rainy Sunday without skipping a single scene?',
    placeholder: 'e.g., Before Sunrise, purely for the walk through Vienna.',
  },
  {
    id: 'ib_sunday_morning',
    category: 'Daily Life',
    question: 'Walk me through your ideal unhurried Sunday morning from wake-up to noon.',
    placeholder: 'e.g., Pour-over on the balcony, crossword in pencil, and fresh sourdough.',
  },
  {
    id: 'ib_double_feature',
    category: 'Cinema',
    question: 'If we planned an indie double-feature night with homemade snacks, what two films are playing?',
    placeholder: 'e.g., Past Lives followed by In the Mood for Love, with chili-crisp popcorn.',
  },
  {
    id: 'ib_bookshop_date',
    category: 'Books',
    question: 'What shelf in a used bookstore do you wander toward first, and what is your go-to coffee order?',
    placeholder: 'e.g., Translated fiction and an iced oat cortado.',
  },
  {
    id: 'ib_daily_ritual',
    category: 'Daily Life',
    question: 'What small everyday habit brings you unexpected calm after a busy week?',
    placeholder: 'e.g., Putting my phone in a drawer at 8 PM and cooking pasta from scratch.',
  },
];
