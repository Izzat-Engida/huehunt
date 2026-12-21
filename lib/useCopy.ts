"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { copyText } from "./format";

/** Copy with a short-lived confirmation message (meant for a polite live region). */
export function useCopy(ms = 1800) {
  const [message, setMessage] = useState<string | null>(null);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const copy = useCallback(
    async (text: string, what: string) => {
      const ok = await copyText(text);
      setMessage(ok ? `Copied ${what}` : "Couldn't copy. Select the text and copy it instead.");
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setMessage(null), ms);
      return ok;
    },
    [ms],
  );

  return { copy, message };
}
