import type { TargetAndTransition, Variants } from "framer-motion";

/** In the order the library applies them, so nothing moves differently. */
const MOVES = {
  x: "translateX",
  y: "translateY",
  scale: "scale",
  scaleX: "scaleX",
  scaleY: "scaleY",
  rotate: "rotate",
  skewX: "skewX",
} as const;
type Move = keyof typeof MOVES;

const isMove = (key: string): key is Move => key in MOVES;

function written(move: Move, value: string | number = move.startsWith("scale") ? 1 : 0) {
  const unit = typeof value === "string" || move.startsWith("scale") ? "" : move === "x" || move === "y" ? "px" : "deg";
  return `${MOVES[move]}(${value}${unit})`;
}

/**
 * The same entrance, played by the browser's compositor (on the graphics chip).
 *
 * The library works out x, y, scale... in JavaScript for every frame, and each
 * frame then makes the browser go over the whole page; as one `transform` it only
 * starts the animation. Wrap every set of variants that moves something in this.
 */
export function composited(variants: Variants): Variants {
  const states = Object.entries(variants);
  // Every state names the same moves, or they couldn't blend into each other.
  const used = (Object.keys(MOVES) as Move[]).filter((move) =>
    states.some(([, state]) => move in (typeof state === "function" ? (state(1, {}, {}) as object) : state)),
  );
  const convert = (state: TargetAndTransition): TargetAndTransition => {
    if (!Object.keys(state).some(isMove)) return state;
    const rest = Object.fromEntries(Object.entries(state).filter(([key]) => !isMove(key)));
    const values = state as Partial<Record<Move, string | number>>;
    return { ...rest, transform: used.map((move) => written(move, values[move])).join(" ") };
  };
  return Object.fromEntries(
    states.map(([name, state]) => [
      name,
      typeof state === "function"
        ? (...args: Parameters<typeof state>) => convert(state(...args) as TargetAndTransition)
        : convert(state),
    ]),
  );
}
