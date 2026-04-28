export type WeekDefinition = {
  number: number;
  slug: string;
  shortTitle: string;
  landingTitle?: string;
  summary: string;
  theme: string;
  path: string;
};

export const weeks: WeekDefinition[] = [
  {
    number: 1,
    slug: 'mathnasium-earth-week-life-lab',
    shortTitle: 'Mathnasium Earth Week Life Lab',
    landingTitle: 'Mathnasium Earth Week Life Lab "Game of Life"',
    summary: "Predict the next generation of a tiny Conway's Game of Life seed grid.",
    theme: 'Earth Week',
    path: '/week/1/'
  }
];

export const sortedWeeks = [...weeks].sort((a, b) => a.number - b.number);

export const latestWeek = weeks.reduce((latest, week) => (week.number > latest.number ? week : latest), weeks[0]);

export function getWeekByNumber(number: number) {
  return weeks.find((week) => week.number === number);
}
