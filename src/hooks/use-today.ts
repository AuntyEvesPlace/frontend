"use client";

import { useEffect, useState } from "react";
import { todayIso } from "@/lib/utils";

/** Today's date, kept right when the app is left open past midnight. */
export function useToday(): string {
  const [today, setToday] = useState(todayIso);

  useEffect(() => {
    const check = () => setToday(todayIso());
    const intervalId = window.setInterval(check, 60_000);
    document.addEventListener("visibilitychange", check);
    window.addEventListener("focus", check);
    window.addEventListener("pageshow", check);
    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener("visibilitychange", check);
      window.removeEventListener("focus", check);
      window.removeEventListener("pageshow", check);
    };
  }, []);

  return today;
}
