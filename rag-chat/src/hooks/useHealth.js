import { useState, useEffect } from 'react';
import { checkHealth } from '../api/chat';

export function useHealth() {
  const [online, setOnline] = useState(null); // null=checking, true=ok, false=offline

  useEffect(() => {
    let cancelled = false;
    const poll = async () => {
      try {
        await checkHealth();
        if (!cancelled) setOnline(true);
      } catch {
        if (!cancelled) setOnline(false);
      }
    };
    poll();
    const id = setInterval(poll, 10000);
    return () => { cancelled = true; clearInterval(id); };
  }, []);

  return online;
}
