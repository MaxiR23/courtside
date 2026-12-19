# 0088. No grid background

- Status: Accepted
- Date: 2026-12-19

## Context

Issue 474. The owner no longer wants the faint square line grid. It was drawn
behind every page header (`PageHeader`, [ADR 0083](0083-one-page-header-for-every-page.md)),
the home hero card frame, the game page's venue placeholder, the All-Star live
plate and the All-Star video placeholder.

## Decision

- No page header, frame or placeholder draws a square line grid.
- `PageHeader` has no grid layer and no `grid` prop. The tokens only the grid
  used are retired.
- A guard test fails on any hairline-to-transparent gradient in a component or
  a route.
- This partially supersedes ADR 0083: its "owns the grid background", its "grid
  size" among the layout values and its "only `PageHeader` draws the header
  grid" no longer hold. The rest of ADR 0083 stays in force.

## Consequences

- The headers keep their ground, divider, glows and watermarks.
- The venue strip without a photo shows the arena name and city alone.
- A grid that comes back needs a new decision.
