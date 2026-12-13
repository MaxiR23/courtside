# 0087. Cup seeds from the tiebreakers

- Status: Accepted
- Date: 2026-12-12

## Context

Issue 472. Every Cup build since 2026-11-26 failed with `two games in the slot
east-qf-1`. [ADR 0028](0028-cup-feed.md) took seeds 1 to 3 and the wild card as
the first four rows of each conference table, but the provider does not order
the table by seed: in 2026-27 the East winners came ATL, DET, PHI, and the rows
after the fourth are in no rank order. The real quarterfinals (BOS at DET, PHI
at ATL, SAS at DAL, MEM at POR) show the league's rule.

## Decision

- The winner of a group is its row tagged `won_group`; with no tag in the
  group, its row with the lowest table `position`, then the earliest in the
  table. This is chosen per group.
- Seeds 1 to 3 are the three group winners of a conference ranked by group win
  percentage, then point differential, then points scored (higher first, a
  missing value last), then table order.
- The wild card is the non-winner tagged `wild_card`, else the best non-winner
  by the same ranking.
- The wild card list is every non-winner: the wild card first, then the rest by
  the same ranking.
- A side's `standing.seed` is its seed, 1 to 4 (4 is the wild card), and null
  for any other team.
- A quarterfinal goes to `qf-1` when it has seed 1 or the wild card, and to
  `qf-2` otherwise.
- One function derives the seeds once per conference and every reader (the
  placement, the projections, the wild card list and the standings) uses it.
  The conference table's row order is never read as a seed.

## Consequences

- The feed's shape and its generated types do not change.
- The past Cup feed keeps its quarterfinal placement by start time and its null
  seed labels ([ADR 0053](0053-season-level-rules-for-past-seasons.md)), but its `standing.seed` and
  wild card list follow this rule when it is next built. A stored past Cup feed
  keeps the row-order values until it is rebuilt, because `SEASON_BUILD_VERSION`
  is not changed.
- The conference table's `position` is a rank inside the group, not a seed in
  the conference.
