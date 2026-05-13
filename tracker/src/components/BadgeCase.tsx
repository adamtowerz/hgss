"use client";

interface Props {
  badges: boolean[];
}

// Badge names for Johto (0-7) and Kanto (8-15)
const BADGE_NAMES = [
  "Zephyr","Hive","Plain","Fog","Storm","Mineral","Glacier","Rising",
  "Boulder","Cascade","Thunder","Rainbow","Soul","Marsh","Volcano","Earth",
];

const BADGE_REGIONS = ["Johto", "Kanto"];

export function BadgeCase({ badges }: Props) {
  return (
    <div className="bg-[#12122a] border border-[#2a2a5e] rounded-xl p-4">
      <h3 className="text-[#4fc3f7] text-xs font-bold uppercase tracking-widest mb-3">Badges</h3>
      {[0, 1].map(region => (
        <div key={region} className="mb-3 last:mb-0">
          <div className="text-[10px] text-gray-500 uppercase tracking-wider mb-1.5">
            {BADGE_REGIONS[region]}
          </div>
          <div className="flex gap-2 flex-wrap">
            {Array.from({ length: 8 }, (_, i) => {
              const idx = region * 8 + i;
              const earned = badges[idx] ?? false;
              return (
                <div key={idx} className="flex flex-col items-center gap-0.5">
                  <div
                    className={`w-8 h-8 rounded-full border-2 flex items-center justify-center text-sm
                      transition-all duration-300
                      ${earned
                        ? "border-[#ffd54f] bg-[#ffd54f]/20 shadow-[0_0_8px_rgba(255,213,79,0.6)]"
                        : "border-[#2a2a5e] bg-[#0d0d1a] opacity-40"
                      }`}
                  >
                    {earned ? "✦" : "○"}
                  </div>
                  <span className={`text-[8px] ${earned ? "text-[#ffd54f]" : "text-gray-600"} text-center leading-tight`}>
                    {BADGE_NAMES[idx]}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}
