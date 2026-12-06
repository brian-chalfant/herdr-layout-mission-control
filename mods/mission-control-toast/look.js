// What each notification level looks like: plate word, its small caption, and
// color names from eva.js `C` (kept as names so this file loads without gpui).
// Red is for warnings only; error blinks while MOTION is on.
const LOOK = {
  error: {
    kanji: "ALERT",
    word: "ERROR",
    plate: "red",
    ink: "white",
    blink: true,
  },
  warning: {
    kanji: "WARN",
    word: "CAUTION",
    plate: "red",
    ink: "white",
    blink: false,
  },
  success: {
    kanji: "CLEAR",
    word: "SUCCESS",
    plate: "green",
    ink: "ink",
    blink: false,
  },
  info: {
    kanji: "NOTICE",
    word: "INFO",
    plate: "purple",
    ink: "white",
    blink: false,
  },
};

export const look = (level) => ({ ...(LOOK[level] ?? LOOK.info) });

// Herdr's "<machine> needs login; run hc machine login <machine>" body, as the
// shipped toast reads it.
export function loginCommand(body) {
  const m =
    /^([a-z0-9][a-z0-9_.-]{0,31}) needs login; run hc machine login \1$/.exec(
      body ?? "",
    );
  return m ? { machine: m[1], command: `hc machine login ${m[1]}` } : null;
}
