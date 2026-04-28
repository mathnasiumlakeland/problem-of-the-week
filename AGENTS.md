# Repository Guidelines

## Scope

These instructions apply to the whole repository.

## Project Overview

This is a static SvelteKit site for Mathnasium-style interactive weekly problems. It uses Svelte 5, TypeScript, Tailwind CSS, PostCSS, Vite, `@sveltejs/adapter-static`, and Bun.

The app is prerendered as static files and uses trailing slashes. GitHub Pages deployment sets `BASE_PATH` during the build, so route and asset links must remain base-path safe.

## Commands

- Install dependencies with `bun install`.
- Start the dev server with `bun run dev`.
- Run type and Svelte checks with `bun run check`.
- Build the static site with `bun run build`.
- Preview a production build with `bun run preview`.

Prefer Bun for package and script execution because `package.json` declares `packageManager: "bun@1.2.0"`.

## Repository Structure

- `src/routes/+layout.ts` enables prerendering and `trailingSlash = 'always'`.
- `src/routes/+page.svelte` is the landing page and archive.
- `src/routes/latest/` redirects to the highest-numbered week from `src/lib/weeks.ts`.
- `src/routes/week/[week]/` loads week metadata and renders the matching interactive component.
- `src/lib/weeks.ts` is the source of truth for week metadata, numeric ordering, and latest-week selection.
- `src/lib/problems/weekN/` contains week-specific interactive components.
- `src/lib/components/` contains reusable visual or UI components.
- `src/lib/game-of-life.ts` contains Week 1 domain logic and puzzle data.
- `static/` contains static assets served from the site root.

## Svelte and TypeScript Conventions

- Use Svelte 5 runes for new component state: `$state`, `$derived`, `$effect`, and `$props`.
- Prefer `$derived` for computed values. Use `$effect` only for browser integration, imperative subscriptions, or external side effects.
- Use Svelte 5 event attributes such as `onclick={handler}` instead of legacy `on:click`.
- Keep TypeScript strict and avoid loosening compiler options.
- Keep shared domain logic in `.ts` files under `src/lib/` when it can be tested or reasoned about independently from a component.
- Use keyed `{#each}` blocks for dynamic lists when a stable key is available.

## Routing and Static Export

- Keep pages prerender-compatible. Do not add server-only route behavior unless the deployment target changes.
- When adding dynamic week pages, update `entries` behavior through `src/lib/weeks.ts` rather than hardcoding separate route lists.
- Preserve trailing-slash paths such as `/week/1/`.
- Use `$app/paths` helpers:
  - `resolve(path)` for internal links.
  - `base` when constructing static asset URLs such as favicons.
- Do not hardcode root-relative links or asset paths that would break under a GitHub Pages base path.

## Adding a New Week

1. Add a new `WeekDefinition` entry to `src/lib/weeks.ts` with a numeric `number`, stable `slug`, display titles, summary, theme, and `/week/N/` path.
2. Add the interactive component under `src/lib/problems/weekN/`.
3. Import and render that component from `src/routes/week/[week]/+page.svelte`.
4. Keep the landing archive working from `sortedWeeks` and keep `/latest/` driven by `latestWeek`.
5. Run `bun run check` and `bun run build`.

## Styling and UI

- Tailwind is configured in `tailwind.config.js`; global CSS lives in `src/app.css`.
- Prefer component-scoped styles for week-specific visuals, using `style lang="postcss"` when needed.
- Keep the landing page visually neutral so individual weeks can have distinct themes.
- For interactive weekly activities, preserve accessibility basics: semantic landmarks, button labels, focus-visible states, `aria-live` status text, and mobile-safe controls.
- Avoid introducing a large UI library unless the repository already depends on it or the task explicitly requires it.

## Generated Files and Deployment

- Do not edit generated output in `build/`, `.svelte-kit/`, `.vite/`, or Playwright reports unless explicitly asked.
- The GitHub Pages workflow builds with Bun and uploads `build/`.
- If deployment paths are involved, account for `BASE_PATH` in `svelte.config.js`.

## Change Discipline

- Keep edits narrowly scoped to the requested task.
- Do not reformat unrelated files.
- Do not modify the generated static build output unless the user specifically asks for a prebuilt artifact.
- Before finishing code changes, run the smallest relevant validation command, usually `bun run check`, and run `bun run build` for routing, deployment, or static-export changes.
