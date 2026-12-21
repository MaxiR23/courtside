# 0094. Six reads in flight per build

- Status: Accepted
- Date: 2026-12-21

## Context

Issue 489. The limit of four reads in flight per build (ADR 0058) bounds how fast
a cold first load can be. Cold All-Star builds measured twice at each limit took
6.3 s on average with four and 4.9 s with six, with the same requests, the same
output and no rate limit. The evidence is narrow: two runs per limit, times that
vary between runs, and no improvement for the 2025 edition.

## Decision

- A budgeted build keeps at most six reads in flight, still with no pause.
- The limit covers every `ReadBudget`, past and current, and the award documents,
  which use the same constant.
- The read budgets, the stop on a 429 or 503, the client's cap of 8 (ADR 0062),
  the identity lane of 8 (ADR 0061) and the stars job's 4 (ADR 0065) do not
  change.

This partially supersedes ADR 0058 (the limit of four reads in flight only). ADRs
0059, 0061, 0066 and 0067 repeat that limit and are read with six.

## Consequences

- No build sends more requests, but they go out in a denser burst, so a rate
  limit is more likely. A 429 or 503 pauses every request of the client
  (ADR 0062), live scores included.
- One build can now hold 6 of the 8 client slots, leaving 2 for the games job and
  other builds, and two concurrent builds fill the cap.
- If rate limits appear in the logs, the limit goes back down with a new ADR.
