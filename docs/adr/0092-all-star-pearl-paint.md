# 0092. All-Star pearl paint

- Status: Superseded by 0093 for the star's duration only
- Date: 2026-12-20

## Context

Issue 482, the third of the painted headers of ADR 0089. The All-Star header after
the Championship is drawn in a pearl gray with the dark ink, as in the owner's
approved images (desktop and mobile). All-Star teams are guest teams with no
colors (ADR 0025, ADR 0026), so there is no champion color to paint with and
nothing to serve. ADR 0089 painted the All-Star header with the champion's color
by the circle, and ADR 0091 kept the circle for it; neither fits.

## Decision

- The All-Star header in the `after` state (the current and the past editions) is
  painted with `--allstar-pearl` and the dark ink. Both are constants of the page:
  no feed field, no team color and no lightness is computed. `before` and `live`
  are not painted.
- It reveals with a turning star: a ten-point star polygon grows from the center
  of the MVP plate (the box center without one) from scale 0 and -20deg to 16deg,
  over 1360ms with `cubic-bezier(0.3, 0.6, 0.3, 1)`, its points ending at the
  header's farthest corner from that center. A solid pearl layer fades in over the
  last quarter to fill between the points. It is a preset of the shared
  `PaintReveal` (`starReveal`), once on mount and never on scroll; the ink moves
  over the same time; under reduced motion the pearl shows at once.
- The mobile sticky nav bar is pearl at 92% with the blur at rest and see-through
  while the star plays.
- The MVP plate takes the pearl plate tone with the dark ink, a soft scrim in the
  same tone behind the name, and no corner marks. The header has no divider line.
- The painted header's nav row and first line sit at
  `--allstar-header-nav-top` and `--allstar-header-first-line-offset` on desktop,
  and at `--allstar-header-nav-top-mobile` and
  `--allstar-header-first-line-offset-mobile` on mobile.
- After the Championship, Games is the first section and its rows list replaces
  the cards (`live` keeps the cards); the hero stats are Games, Teams and
  Championship.

This partially supersedes ADR 0089 (the All-Star header's paint, ink source and
reveal shape), ADR 0091 (its "the All-Star header keeps the circle") and ADR 0083
(the painted All-Star header's nav row and first line, desktop and mobile).

## Consequences

- AA holds by construction: dark on pearl 13.1:1, the 84% muted ink 9.3:1, on the
  plate 11.0:1 and 8.1:1, the light label on the dark tag fill 15.8:1.
- A later painted header with a team color of its own does not reuse the star: the
  star is for the pearl.
