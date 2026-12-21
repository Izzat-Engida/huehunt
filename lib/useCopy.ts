"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { copyText } from "./export";

/** Copy with a short-lived "Copied" toast message (render it in a polite live region). */
export function useCopy(ms = 1800) {
  const [message, setMessage] = useState<string | null>(null);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const say = useCallback(
    (text: string) => {
      setMessage(text);
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setMessage(null), ms);
    },
    [ms],
  );

  const copy = useCallback(
    async (text: string, what: string) => {
      const ok = await copyText(text);
      say(ok ? `Copied ${what}` : "Couldn't copy. Select the text and copy it instead.");
      return ok;
    },
    [say],
  );

  return { copy, say, message };
}
