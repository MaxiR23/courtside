# 0090. Champion logo disc

- Status: Superseded by 0093 for the reveal circle's easing only
- Date: 2026-12-20

## Context

Issue 479, from the owner's approved Cup design. The Cup header painted by
[ADR 0089](0089-champion-paint.md) drew the logo with an outline that followed its
silhouette, hid the primary half of the champion bar, and revealed the paint with a
curve that covered the header in under half the time. The approved image shows
the logo in a round disc, both bar halves, a steady reveal, a lifted nav row and
a larger title.

## Decision

- On a painted header, the champion logo sits centered in a round disc filled with
  the paint color, with a ring in the ink (6px, 5px on mobile) and a soft drop
  shadow (`0 30px 50px` at 35%, spread 6px on every width: the shadow token does not follow the mobile ring). The logo has no outline and no shadow of its own.
- The disc is one shared component, `ChampionDisc`, for every painted header with a
  team logo. The page sizes its box.
- The logo fits inside the disc's inner circle without touching the ring and is never
  clipped: a centered square of 70.71% of the disc (212px on desktop, 106px on mobile).
- The champion bar keeps both halves on a painted header; the primary half is drawn in
  `--color-bg`.
- The reveal circle ends at the header's farthest corner from the logo, with a linear
  easing, so it is visible for its whole duration.
- On a painted Cup header on desktop, the nav row's top is `--cup-header-nav-top` (9px)
  and the first line sits `--cup-header-first-line-offset` (31px) below it, and the H1
  is `--cup-title-size-painted`, per the approved image. Partially supersedes
  [ADR 0083](0083-one-page-header-for-every-page.md) for the painted Cup header only.
  Mobile and every other page keep ADR 0083.
- Supersedes the logo ring of ADR 0089.

## Consequences

- Circles appear in the painted headers, an exception to "Square corners everywhere".
- The Finals hero uses the same piece.
- `PageHeader` takes the nav row top and the first-line offset as optional token
  references.
- `--ink-ring` is read only by `ChampionDisc`.
- When the painted header replaces the loading state, the nav row moves up by the
  difference between ADR 0083's offset and `--cup-header-nav-top` (a one-time shift on
  desktop only).
