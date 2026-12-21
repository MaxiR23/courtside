# 0093. Shorter paint reveals

- Status: Accepted
- Date: 2026-12-21

## Context

Issue 485. The champion paint reveals feel slow, and the Cup circle and the
Finals curtain run at a constant speed. ADR 0090 made the circle linear so that it
is visible for its whole duration, ADR 0091 gave the curtain 1.3s with the same
ease, and ADR 0092 gave the star 1360ms with its own curve.

## Decision

- The Cup circle lasts 0.9s (it was 1.8s), the Finals curtain 0.8s (it was 1.3s)
  and the All-Star star 0.9s (it was 1360ms).
- The three use one curve, `cubic-bezier(0.3, 0.6, 0.3, 1)`, which starts fast and
  ends softly. It is written once, in `--paint-circle-ease`; the curtain and the
  star alias it.
- The ink still moves over the same time and with the same curve as its reveal.
- The shapes, the origins, the curtain's 140ms lead, the star's turn, frames and
  settle fraction, and the reduced motion behavior do not change.

This partially supersedes ADR 0090 (the circle's linear easing), ADR 0091 (the
curtain's duration and ease) and ADR 0092 (the star's duration).

## Consequences

- The circle covers most of the header early and slows down at the end; ADR 0090's
  steady growth is given up for a faster reveal.
- With two layers the curtain ends 0.94s after it starts (the lead plus 0.8s).
- A change to `--paint-circle-ease` changes the three reveals.
