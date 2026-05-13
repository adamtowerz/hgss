"use client";

interface Props {
  hp: number;
  maxHp: number;
  showNumbers?: boolean;
}

export function HPBar({ hp, maxHp, showNumbers = false }: Props) {
  if (maxHp === 0) return null;
  const pct = Math.max(0, Math.min(100, (hp / maxHp) * 100));
  const color =
    pct > 50 ? "#4caf50" :
    pct > 20 ? "#ff9800" :
               "#f44336";
  const critical = pct <= 20;

  return (
    <div className="flex items-center gap-1.5 w-full">
      {showNumbers && (
        <span className="text-[10px] text-gray-400 font-mono shrink-0">
          {hp}/{maxHp}
        </span>
      )}
      <div className="flex-1 h-2 bg-gray-800 rounded-full overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-300 ${critical ? "hp-critical" : ""}`}
          style={{ width: `${pct}%`, backgroundColor: color }}
        />
      </div>
    </div>
  );
}
