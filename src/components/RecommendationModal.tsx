import { useState } from 'react';
import { BookOpen, Coffee, Film, X } from 'lucide-react';

interface RecommendationModalProps {
  recipientName: string;
  initialCategory?: 'book' | 'movie' | 'daily_life';
  onClose: () => void;
  onSubmit: (payload: {
    category: 'book' | 'movie' | 'daily_life';
    title: string;
    creatorOrContext: string;
    note: string;
  }) => Promise<void>;
}

export function RecommendationModal({
  recipientName,
  initialCategory = 'book',
  onClose,
  onSubmit,
}: RecommendationModalProps) {
  const [category, setCategory] = useState<'book' | 'movie' | 'daily_life'>(initialCategory);
  const [title, setTitle] = useState('');
  const [creatorOrContext, setCreatorOrContext] = useState('');
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || !creatorOrContext.trim() || !note.trim()) {
      setError('Please complete the title, author/context, and your personal note.');
      return;
    }
    setError('');
    setSubmitting(true);
    try {
      await onSubmit({ category, title, creatorOrContext, note });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to send recommendation.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-black/45 backdrop-blur-xs flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="rec-modal-title"
    >
      <div className="bg-white border border-[#E4E4DF] rounded-2xl max-w-lg w-full p-6 md:p-8 space-y-5 shadow-xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-[#6B6A65]">Mutual Exchange</p>
            <h2 id="rec-modal-title" className="font-display text-2xl font-semibold text-[#141413] mt-0.5">
              Recommend something to {recipientName}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close recommendation modal"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-[#575652] hover:bg-[#F1F1EE] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <span className="block text-xs font-semibold text-[#575652] mb-2">Category</span>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => setCategory('book')}
                className={`min-h-[44px] px-3 py-2 rounded-lg text-sm font-medium flex items-center justify-center gap-2 border transition-colors whitespace-nowrap ${
                  category === 'book'
                    ? 'bg-[#141413] text-white border-[#141413]'
                    : 'bg-white text-[#353431] border-[#E4E4DF] hover:bg-[#F8F8F6]'
                }`}
              >
                <BookOpen className="w-4 h-4 shrink-0" />
                <span>Book</span>
              </button>
              <button
                type="button"
                onClick={() => setCategory('movie')}
                className={`min-h-[44px] px-3 py-2 rounded-lg text-sm font-medium flex items-center justify-center gap-2 border transition-colors whitespace-nowrap ${
                  category === 'movie'
                    ? 'bg-[#141413] text-white border-[#141413]'
                    : 'bg-white text-[#353431] border-[#E4E4DF] hover:bg-[#F8F8F6]'
                }`}
              >
                <Film className="w-4 h-4 shrink-0" />
                <span>Movie</span>
              </button>
              <button
                type="button"
                onClick={() => setCategory('daily_life')}
                className={`min-h-[44px] px-3 py-2 rounded-lg text-sm font-medium flex items-center justify-center gap-2 border transition-colors whitespace-nowrap ${
                  category === 'daily_life'
                    ? 'bg-[#141413] text-white border-[#141413]'
                    : 'bg-white text-[#353431] border-[#E4E4DF] hover:bg-[#F8F8F6]'
                }`}
              >
                <Coffee className="w-4 h-4 shrink-0" />
                <span>Daily Life</span>
              </button>
            </div>
          </div>

          <div>
            <label htmlFor="rec-title" className="block text-xs font-semibold text-[#575652] mb-1.5">
              {category === 'book'
                ? 'Book Title'
                : category === 'movie'
                  ? 'Film Title'
                  : 'Place, Habit, or Ritual'}
            </label>
            <input
              id="rec-title"
              type="text"
              maxLength={120}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={
                category === 'book'
                  ? 'e.g., Stations of the Tide'
                  : category === 'movie'
                    ? 'e.g., After Yang'
                    : 'e.g., Rainy-day botanical garden walk'
              }
              className="w-full min-h-[44px] px-3.5 py-2.5 rounded-lg border border-[#D8D7D0] text-sm text-[#141413] focus:outline-none focus:ring-2 focus:ring-[#9F1239]/30 focus:border-[#9F1239]"
            />
          </div>

          <div>
            <label htmlFor="rec-creator" className="block text-xs font-semibold text-[#575652] mb-1.5">
              {category === 'book'
                ? 'Author'
                : category === 'movie'
                  ? 'Director or Year'
                  : 'Neighborhood or Timing'}
            </label>
            <input
              id="rec-creator"
              type="text"
              maxLength={120}
              value={creatorOrContext}
              onChange={(e) => setCreatorOrContext(e.target.value)}
              placeholder={
                category === 'book'
                  ? 'e.g., Michael Swanwick'
                  : category === 'movie'
                    ? 'e.g., Kogonada (2021)'
                    : 'e.g., Sunday mornings before 10 AM'
              }
              className="w-full min-h-[44px] px-3.5 py-2.5 rounded-lg border border-[#D8D7D0] text-sm text-[#141413] focus:outline-none focus:ring-2 focus:ring-[#9F1239]/30 focus:border-[#9F1239]"
            />
          </div>

          <div>
            <label htmlFor="rec-note" className="block text-xs font-semibold text-[#575652] mb-1.5">
              Why it reminded you of {recipientName}
            </label>
            <textarea
              id="rec-note"
              rows={3}
              maxLength={400}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Share a quick thought on why they might enjoy this..."
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#D8D7D0] text-sm text-[#141413] focus:outline-none focus:ring-2 focus:ring-[#9F1239]/30 focus:border-[#9F1239]"
            />
          </div>

          {error && (
            <p className="text-xs font-medium text-[#9F1239]" role="alert">
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] px-4 py-2 rounded-lg text-sm font-medium text-[#575652] hover:bg-[#F1F1EE] transition-colors whitespace-nowrap"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="min-h-[44px] px-5 py-2 rounded-lg bg-[#9F1239] text-white text-sm font-medium hover:bg-[#881337] disabled:opacity-50 transition-colors whitespace-nowrap"
            >
              {submitting ? 'Sending...' : 'Send Recommendation'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
