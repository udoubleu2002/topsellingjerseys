import type { Player } from "@/lib/schema";

export function Highlights({ player }: { player: Player }) {
  return (
    <ul className="highlights">
      {player.highlights.map((h, i) => (
        <li key={i}>{h.text}</li>
      ))}
    </ul>
  );
}
