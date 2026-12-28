import type { Talk } from '../talk';
import { ZONE01_TALKS } from './zone01';

/** One file for each zone. Every talk has its own name. */
export const TALKS: Record<string, Talk> = { ...ZONE01_TALKS };
