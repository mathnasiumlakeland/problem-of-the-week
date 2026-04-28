import { error } from '@sveltejs/kit';
import { getWeekByNumber, weeks } from '$lib/weeks';
import type { EntryGenerator, PageLoad } from './$types';

export const prerender = true;

export const entries: EntryGenerator = () => weeks.map((week) => ({ week: String(week.number) }));

export const load: PageLoad = ({ params }) => {
  const weekNumber = Number.parseInt(params.week, 10);

  if (!Number.isInteger(weekNumber) || String(weekNumber) !== params.week) {
    throw error(404, 'Week not found');
  }

  const week = getWeekByNumber(weekNumber);

  if (!week) {
    throw error(404, 'Week not found');
  }

  return { week };
};
