# 0089. Champion paint on the seasonal headers

- Status: Superseded by 0090 for the logo ring only, and by 0091 for the Finals champion hero's reveal shape only, and by 0092 for the All-Star header's paint, ink and reveal shape only
- Date: 2026-12-20

## Context

Issue 476, the first of three. The owner wants the header of a finished seasonal
section painted with its champion's color: the Cup header (this change), the
Finals champion hero and the All-Star header after the event (the next two).
[`docs/design-team-identity.md`](../design-team-identity.md) keeps team colors out
of the page chrome (decision 3 and "Team colors are data, not chrome"); these
three headers are the exception.

## Decision

- On the Cup header, the Finals champion hero and the All-Star header after the
  event, a color is the header background over the whole header box, nav row
  included. The edge is hard.
- The ink rule: the WCAG relative luminance of the primary is above 0.179, the
  ink is `dark`, else `light`. The light ink is `--color-ink` and the dark ink is
  `--color-bg`; secondary texts are drawn at 84%, rules at 18% and the logo ring
  at 90%.
- The feeds carry the ink: `CupFeed.championInk` and `Champion.ink` (an `Ink`
  enum, `light` or `dark`). They are null without colors, added when the feed is
  served by `with_accents` (the ADR 0072 mechanism, so past seasons get them too),
  never stored, and need no rebuild and no build version change. `ink_of` in
  `team_identity.py` is the rule.
- `/web` computes no color. One shared piece reveals the paint: `reveal.ts`
  (presets, ink roles, the action) and the `PaintReveal` layer. The paint grows as
  a circle from the logo center and the texts, tags, rules and nav move to the ink
  over the same time. It plays once on mount and never on scroll. Under reduced
  motion, or without animation support, the painted header shows at once.
- The nav follows the ink through one optional `ink` prop on `PageHeader` and
  `NavRow`. The nav dropdown and the season selector keep their own surfaces.
- The logo gets an outline that follows its silhouette (6px, 5px on mobile) in
  the ink color, over its existing shadow.

This partially supersedes decision 3 and the "Team colors are data, not chrome"
rule of `docs/design-team-identity.md`, for these three headers only. Those rules
are not in an ADR, so no ADR status changes.

## Consequences

- `ink_of` is a seasonal-only helper in the core `team_identity.py`, listed under
  principle 5 as ADR 0072's are.
- The Cup and playoffs schemas change and the web types are regenerated.
- Near the threshold the contrast is under WCAG AA for small text (a primary of
  `#0077c0` gives 3.91 for the text ink and 3.19 for the muted ink).
- Another painted header needs a new decision.
