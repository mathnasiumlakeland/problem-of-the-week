import { latestWeek } from '$lib/weeks';

export const prerender = true;

export function load() {
  return { latestWeek };
}
