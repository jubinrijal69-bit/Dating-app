import type { CompatibilityBreakdown } from '../types/dating';

interface CompatibilityBreakdownCardProps {
  breakdown: CompatibilityBreakdown;
  candidateName: string;
}

export function CompatibilityBreakdownCard({
  breakdown,
  candidateName,
}: CompatibilityBreakdownCardProps) {
  const dimensions = [
    { label: 'Books & Reading', score: breakdown.booksScore, weight: '35%' },
    { label: 'Movies & Cinema', score: breakdown.moviesScore, weight: '35%' },
    { label: 'Daily Life Habits', score: breakdown.dailyLifeScore, weight: '30%' },
  ];

  return (
    <div className="bg-white border border-[#E4E4DF] rounded-2xl p-6 space-y-6">
      <div className="flex items-baseline justify-between gap-4 border-b border-[#E4E4DF] pb-4">
        <div>
          <p className="text-xs font-medium text-[#6B6A65]">Compatibility with {candidateName}</p>
          <h3 className="font-display text-xl font-semibold text-[#141413] mt-0.5">
            Match Breakdown
          </h3>
        </div>
        <div className="text-right">
          <span className="font-display text-3xl font-semibold text-[#9F1239] tabular-nums">
            {breakdown.overallPercentage}%
          </span>
          <p className="text-xs text-[#6B6A65]">Overall Fit</p>
        </div>
      </div>

      <div className="space-y-4">
        {dimensions.map((dim) => (
          <div key={dim.label} className="space-y-1.5">
            <div className="flex items-center justify-between text-sm">
              <span className="font-medium text-[#141413]">
                {dim.label} <span className="text-xs text-[#6B6A65] font-normal">({dim.weight})</span>
              </span>
              <span className="font-semibold text-[#141413] tabular-nums">{dim.score}%</span>
            </div>
            <div className="h-2 w-full bg-[#F1F1EE] rounded-full overflow-hidden">
              <div
                className="h-full bg-[#9F1239] transition-all duration-300"
                style={{ width: `${dim.score}%` }}
              />
            </div>
          </div>
        ))}
      </div>

      {breakdown.highlights.length > 0 && (
        <div className="pt-4 border-t border-[#E4E4DF] space-y-2">
          <p className="text-xs font-semibold text-[#6B6A65]">Why you align</p>
          <ul className="space-y-1.5 text-sm text-[#353431]">
            {breakdown.highlights.map((item) => (
              <li key={item} className="leading-snug">
                {item}
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="pt-4 border-t border-[#E4E4DF] space-y-2.5">
        <p className="text-xs font-semibold text-[#6B6A65]">Daily Life Rhythm Comparison</p>
        <div className="divide-y divide-[#F1F1EE]">
          {breakdown.habitAlignments.map((habit) => (
            <div
              key={habit.key}
              className="py-2 flex items-center justify-between gap-3 text-xs"
            >
              <span className="text-[#6B6A65] shrink-0">{habit.label}</span>
              <div className="text-right">
                <span className="font-medium text-[#141413]">{habit.candidateValue}</span>
                <span className="mx-1.5 text-[#A1A09A]" aria-hidden="true">
                  ·
                </span>
                <span
                  className={
                    habit.matchType === 'exact'
                      ? 'text-[#9F1239] font-semibold'
                      : habit.matchType === 'complementary'
                        ? 'text-[#141413] font-medium'
                        : 'text-[#6B6A65]'
                  }
                >
                  {habit.matchType === 'exact'
                    ? 'Exact match'
                    : habit.matchType === 'complementary'
                      ? 'Complementary'
                      : 'Different pace'}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
