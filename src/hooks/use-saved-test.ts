import { useEffect, useState } from "react";
import type { z } from "zod";
import { readTestSession, writeTestSession } from "@/lib/test-session";

// Restore after hydration; never overwrite a stored round with initial render state.
export function useSavedTest<T extends object>(key: string, initial: () => T, schema: z.ZodType<T>) {
  const [state, setState] = useState<T>(initial);
  const [loadedKey, setLoadedKey] = useState("");
  const [saveError, setSaveError] = useState(false);
  useEffect(() => {
    setState(readTestSession(key, schema) ?? initial());
    setLoadedKey(key);
    // Initial defaults only matter when changing the storage identity.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, schema]);
  useEffect(() => {
    if (loadedKey === key) setSaveError(!writeTestSession(key, state));
  }, [key, loadedKey, state]);
  function field<K extends keyof T>(name: K) {
    return (value: T[K] | ((previous: T[K]) => T[K])) => setState((previous) => ({
      ...previous, [name]: typeof value === "function" ? (value as (previous: T[K]) => T[K])(previous[name]) : value,
    }));
  }
  return { state, setState, field, ready: loadedKey === key, saveError };
}