// Traceability: GAL-28, GAL-29 · FR-3 (numbers as text styled as balls, with an accessible label).
import { drawLabel } from '../lib/format.js';

export default function Balls({ draw }) {
  return (
    <div className="balls" data-testid="draw-numbers">
      <span className="sr-only">{drawLabel(draw)}</span>
      <span className="ball-row" aria-hidden="true">
        {draw.numbers.map((n, i) => (
          <span className="ball" key={i}>
            {n}
          </span>
        ))}
        {draw.bonus !== null && draw.bonus !== undefined && (
          <span className="ball ball-bonus" title="Peach Ball">
            {draw.bonus}
          </span>
        )}
      </span>
    </div>
  );
}
