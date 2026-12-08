'use client';

import { useEffect } from 'react';
import { useSearchParams } from 'next/navigation';

export function StatePersistence() {
  const sp = useSearchParams();
  const stateId = sp.get('stateId');

  useEffect(() => {
    if (stateId) {
      // Mirror to localStorage for client-side reads
      localStorage.setItem('pz_preferred_state', stateId);
      // Also set cookie for server-side reads (RSC)
      document.cookie = `pz_preferred_state=${stateId}; path=/; max-age=${
        60 * 60 * 24 * 365
      }; samesite=lax`;
    }
  }, [stateId]);

  return null;
}