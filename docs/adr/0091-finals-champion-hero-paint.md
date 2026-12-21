# 0091. Finals champion hero paint

- Status: Superseded by 0092 for the All-Star header's reveal shape only, and by 0093 for the curtain's duration and ease only
- Date: 2026-12-20

## Context

Issue 478, the second of the three painted headers of ADR 0089. The Finals
champion hero is the largest painted surface and a circle growing from the logo
does not suit it. The paint and the ink must come from the same colors, but the
playoffs `Champion.team.colors` may differ from the identity colors the ink was
computed from (ADR 0072, ADR 0089). The owner's approved image of the painted
hero (desktop) sets its layout, and the Cup already took the shared disc (ADR
0090).

## Decision

- The Finals champion hero reveals its paint with a two-layer diagonal curtain,
  not the circle: the secondary color first, then the primary 140ms later, each
  sweeping in from the right over 1.3s with the one paint ease (an alias of the
  circle ease). One layer when there is no secondary. It plays once on mount and
  never on scroll; under reduced motion the painted hero shows at once. The texts,
  tags, rules and nav move to the ink with the primary layer. The Cup header and
  the All-Star header keep the circle of ADR 0089.
- The playoffs feed's `Champion` carries `colors` (`TeamColors | None`), next to
  `ink`, computed from the same `team_colors` value that gives `ink`. It is added
  when the feed is served by `with_accents` (the ADR 0072 mechanism), never stored,
  and needs no rebuild and no build version change. The hero paint reads
  `champion.colors.primary`, `champion.colors.secondary` and `champion.ink`, never
  `champion.team.colors`. With no colors, no primary, no ink or a historical
  champion the hero is not painted.
- On a painted Finals champion hero on desktop the logo sits in `ChampionDisc`
  (ADR 0090) in a 320px box placed by `--playoffs-hero-disc-*`, the nav row's top
  is `--playoffs-hero-nav-top`, the first line sits
  `--playoffs-hero-first-line-offset` below it, and the H1, the state line and the
  game strip take the image's sizes. Partially supersedes ADR 0083 for the painted
  Finals hero only; mobile and every other page keep it.
- The trophy drawing is the image's ball on a tapered column over a square base.

This partially supersedes ADR 0089 for the Finals champion hero's reveal shape
only, and ADR 0083 for the painted Finals hero's nav row and first line only.

## Consequences

- The playoffs schema and the web types are regenerated.
- The paint tokens gain the curtain duration, lead, ease and shapes.
- Another painted header with its own reveal needs a new decision.
