import { useEffect, useEffectEvent, useLayoutEffect, useRef, type PointerEvent, type RefObject } from "react";

/** Phones, where the chat is a sheet over the page. The same width as Tailwind's max-sm. */
const PHONE = "(width < 40rem)";
/** Let go further down than this, or faster (px per ms), the sheet goes away. */
const FAR = 90;
const FAST = 0.5;

/** Browsers that have it (Chrome, Android) close with the phone's Back; TypeScript doesn't know it yet. */
type CloseWatcherType = new () => EventTarget & { destroy(): void };

/**
 * How the chat comes and goes: it grows out of the chat button (.chat-panel in
 * globals.css) and shrinks back into it. On phones it is also a sheet: it can be
 * dragged down by its top bar, closes with the phone's Back, and stays above the
 * keyboard.
 */
export function useSheet(button: RefObject<HTMLElement | null>, onMinimise: () => void) {
  const sheet = useRef<HTMLDivElement>(null);
  const shade = useRef<HTMLDivElement>(null);
  const leaving = useRef(false);
  const drag = useRef<{ from: number; at: number; time: number; speed: number } | null>(null);

  /** Where it grows from and shrinks to: the middle of the chat button. */
  const aim = useEffectEvent(() => {
    const el = sheet.current;
    const from = button.current?.getBoundingClientRect();
    // offsetLeft and offsetTop, unlike its rectangle, leave the animation out.
    if (el && from) el.style.transformOrigin = `${from.x + from.width / 2 - el.offsetLeft}px ${from.y + from.height / 2 - el.offsetTop}px`;
  });
  // Before the first frame is drawn.
  useLayoutEffect(() => aim(), []);

  /** Plays the way out, then does what closing is for. Dragged down, it goes on down. */
  const leave = (then: () => void, down = false) => {
    const el = sheet.current;
    if (leaving.current) return;
    if (!el || matchMedia("(prefers-reduced-motion: reduce)").matches) return then();
    leaving.current = true;
    const timing: KeyframeAnimationOptions = { duration: down ? 220 : 300, easing: down ? "ease-in" : "cubic-bezier(0.5, 0, 0.8, 0.4)", fill: "forwards" };
    shade.current?.animate({ opacity: 0 }, timing);
    const out: PropertyIndexedKeyframes = down ? { translate: "0 calc(100% + 1.5rem)" } : { scale: [1, 0.08], opacity: [1, 1, 0] };
    el.animate(out, timing).finished.then(then, then);
  };

  const back = useEffectEvent(() => leave(onMinimise));
  useEffect(() => {
    const { CloseWatcher } = window as { CloseWatcher?: CloseWatcherType };
    if (!CloseWatcher || !matchMedia(PHONE).matches) return;
    const watcher = new CloseWatcher();
    watcher.addEventListener("close", () => back());
    return () => watcher.destroy();
  }, []);

  // The keyboard covers the page instead of shrinking it, so the sheet is told how much is left.
  useEffect(() => {
    const view = window.visualViewport;
    const el = sheet.current;
    if (!view || !el) return;
    const fit = () => {
      // Zoomed in, the view is small without a keyboard.
      const typing = view.scale < 1.01 && window.innerHeight - view.height > 120;
      el.toggleAttribute("data-typing", typing);
      el.style.setProperty("--sheet-room", typing ? `${view.height}px` : "100svh");
      el.style.setProperty("--sheet-lift", typing ? `${Math.max(0, window.innerHeight - view.height - view.offsetTop)}px` : "0px");
    };
    fit();
    view.addEventListener("resize", fit);
    view.addEventListener("scroll", fit);
    return () => {
      view.removeEventListener("resize", fit);
      view.removeEventListener("scroll", fit);
    };
  }, []);

  const drop = (event: PointerEvent<HTMLElement>) => {
    const el = sheet.current;
    const held = drag.current;
    drag.current = null;
    if (!el || !held) return;
    const down = event.clientY - held.from;
    if (event.type === "pointerup" && (down > FAR || (down > 20 && held.speed > FAST))) return leave(onMinimise, true);
    el.style.translate = "";
    if (down > 0) el.animate({ translate: [`0 ${down}px`, "0 0"] }, { duration: 200, easing: "ease-out" });
  };

  /** For the top bar. */
  const handle = {
    onPointerDown: (event: PointerEvent<HTMLElement>) => {
      const onButton = (event.target as Element).closest("button");
      if (onButton || !event.isPrimary || leaving.current || !matchMedia(PHONE).matches) return;
      event.currentTarget.setPointerCapture(event.pointerId);
      drag.current = { from: event.clientY, at: event.clientY, time: event.timeStamp, speed: 0 };
    },
    onPointerMove: (event: PointerEvent<HTMLElement>) => {
      const held = drag.current;
      if (!held || !sheet.current) return;
      const passed = event.timeStamp - held.time;
      if (passed > 0) held.speed = (event.clientY - held.at) / passed;
      held.at = event.clientY;
      held.time = event.timeStamp;
      sheet.current.style.translate = `0 ${Math.max(0, event.clientY - held.from)}px`;
    },
    onPointerUp: drop,
    onPointerCancel: drop,
  };

  return { sheet, shade, leave, handle };
}
