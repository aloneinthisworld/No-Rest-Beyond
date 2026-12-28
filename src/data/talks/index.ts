import type { Talk } from '../talk';
import { ZONE01_TALKS } from './zone01';

/** One file for each zone. Every talk has its own name, also across the files. */
export const TALK_FILES: Record<string, Talk>[] = [ZONE01_TALKS];
export const TALKS: Record<string, Talk> = Object.assign({}, ...TALK_FILES);
