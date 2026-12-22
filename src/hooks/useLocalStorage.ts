import { useEffect, useState } from 'react';

export function useLocalStorage<T>(
  key: string,
  initialValue: () => T
): [T, React.Dispatch<React.SetStateAction<T>>] {
  const [value, setValue] = useState<T>(() => {
    try {
      if (typeof window === 'undefined' || !window.localStorage) {
        return initialValue();
      }
      const raw = window.localStorage.getItem(key);
      if (!raw) return initialValue();
      return JSON.parse(raw) as T;
    } catch {
      return initialValue();
    }
  });

  useEffect(() => {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Ignore storage quota or private-mode errors gracefully
    }
  }, [key, value]);

  return [value, setValue];
}
