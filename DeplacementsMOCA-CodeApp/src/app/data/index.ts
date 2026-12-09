import type { Repository } from './types';

/** Mode « mock » pour une démo locale sans Power Platform ; sinon Dataverse. */
export async function loadRepository(): Promise<Repository> {
  if (import.meta.env.VITE_DATA_MODE === 'mock' || import.meta.env.MODE === 'mock') {
    return (await import('./mockRepository')).mockRepository;
  }
  return (await import('./dataverseRepository')).dataverseRepository;
}
