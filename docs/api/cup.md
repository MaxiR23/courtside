# Cup feed

The NBA Cup: the draw, the six group tables, the wild card standings, the
knockout bracket and every Cup game, with every value ready to draw.

## Schema

[`api/schemas/cup.schema.json`](../../api/schemas/cup.schema.json), generated
from the models in `api/app/feeds/cup.py`. When this page and the models
disagree, the models win. The route is decided in
[ADR 0028](../adr/0028-cup-feed.md); the feed is served at `/feeds/cup.json`.
The data of the matchup panel is the [Cup matchup feed](cup-matchup.md), one
per slot id.

Conventions:

- Keys are camelCase.
- No unknown fields are accepted.
- Nullable fields are always present and `null` when absent.
- Times are UTC, as ISO 8601 with a timezone; dates are US Eastern dates.
- Labels are keys and parts (conference, letter, seed), never prose: the page
  writes the words.
- Every team is an `Opponent`, as in the [games feed](games.md).

## Feed

| Field              | Type               | Meaning                                                              | Present |
| ------------------ | ------------------ | -------------------------------------------------------------------- | ------- |
| `season`           | season label       | Such as `2026-27`                                                    | always  |
| `drawn`            | boolean            | Whether the six groups have their teams                              | always  |
| `stage`            | `CupStage`         | `draw`, `group`, `quarterfinals`, `semifinals`, `championship`, `complete` | always |
| `firstGameDate`    | date / null        | The first group game                                                 | null when no group game is scheduled |
| `groupGamesPlayed` | integer (0 to 60)  | Final group games                                                    | always  |
| `groupGamesTotal`  | integer            | Always 60                                                            | always  |
| `champion`         | `Opponent` / null  | The winner of the championship                                       | set exactly when `stage` is `complete` |
| `defendingChampion` | `Opponent` / null | The champion of the previous season's Cup, as its past Cup feed stores it | null for the first Cup (2023-24), when the previous feed is not built or not stored, and on a stored feed from before the field |
| `championInk`      | `light` / `dark` / null | The ink drawn on the champion's primary color: `dark` when its WCAG relative luminance is above 0.179, else `light` ([ADR 0089](../adr/0089-champion-paint.md)) | null with no champion or colors; added when served |
| `championAccent`   | hex / null         | The resolved color of `champion` by the rule of the team identity ([ADR 0072](../adr/0072-resolved-team-colors-in-the-playoffs-and-cup-feeds.md)) | null with no champion or identity; added when served |
| `defendingChampionAccent` | hex / null | The resolved color of `defendingChampion` ([ADR 0072](../adr/0072-resolved-team-colors-in-the-playoffs-and-cup-feeds.md)) | null with none or no identity; added when served |
| `stages`           | `StageEntry[]`     | Exactly 4, in the order group, quarterfinals, semifinals, championship | always |
| `groups`           | `CupGroup[]`       | Exactly 6: East A to C, then West A to C                             | always  |
| `wildCard`         | `WildCardTable[]`  | East then West                                                       | always  |
| `bracket`          | `BracketSlot[]`    | Exactly 7, in the order of `SlotId`                                  | always  |
| `games`            | `CupGames`         | Every Cup game by day, with counts                                   | always  |
| `buildVersion`     | integer / null     | The rules version of a kept season feed ([ADR 0053](../adr/0053-season-level-rules-for-past-seasons.md)) | null on a current feed and on a stored feed from before the field |

## Nested objects

| Object           | Fields                                                                                                                                                                  |
| ---------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `CupRound`       | `group`, `quarterfinals`, `semifinals`, `championship`: the round of a game, a stage entry or a slot (also the `stage` of the `GameCup` mark on the games and game detail feeds) |
| `CupGroupName`   | `conference` (`east`, `west`), `letter` (`A`, `B`, `C`): the one shape of a group label                                                                                  |
| `StageEntry`     | `stage`: `CupRound`; `status`: `StageStatus` (`complete`, `in_progress`, `next`, `upcoming`); `firstDate`, `lastDate`: dates of the round's games, both set or both null  |
| `CupGroup`       | `name`: `CupGroupName`; `teams`: `Opponent[]` (up to 5, empty before the draw); `rows`: `GroupRow[]` (up to 5, empty before the first table); `gamesFinal` (0 to 10); `final` (true exactly when `gamesFinal` is 10) |
| `GroupRow`       | `position` (1 to 5, null); `team`: `Opponent`; `wins`, `losses`; `gamesBehind` (one decimal, null for the leader or when unknown); `differential`: `PerGameDifferential` / null; `total`: `TotalDifferential` / null; `streak`: `Streak` / null; `pointsFor`, `pointsAgainst` (integers, null); `home`, `away`, `overtime`: records such as `2-1` (null); `tag`: `CupTag` / null |
| `CupTag`         | `won_group`, `wild_card`, `eliminated`: from the clinch letter only; null with no clinch                                                                                 |
| `WildCardTable`  | `conference`; `rows`: `WildCardRow[]`                                                                                                                                    |
| `WildCardRow`    | `rank` (from 1); `team`: `Opponent`; `group`: `CupGroupName` / null; `wins`, `losses`; `total`: `TotalDifferential` / null; `pointsFor` (null); `tag`: `CupTag` / null   |
| `CupGames`       | `days`: `CupDay[]` by date; `counts`: `StageCounts`                                                                                                                      |
| `CupDay`         | `date`; `games`: `CupGame[]` (at least one) by start time, then id                                                                                                       |
| `StageCounts`    | `all` (the sum of the rounds), `group`, `quarterfinals`, `semifinals`, `championship`                                                                                    |
| `CupGame`        | `id`; `stage`: `CupRound`; `date` (US Eastern); `startTime`; `away`, `home`: `Opponent`; `status`: `GameStatus`; `score`: `Score` / null (set only when final); `winner` (`away`, `home`, null); `period` (the last period of a final game, 5 and up are overtimes; null when not final or not sent); `broadcast` (null); `venue`; `city` (null); `neutralSite`; `countsInStandings`; `detailAvailable` |
| `BracketSlot`    | `id`: `SlotId`; `round`: `CupRound`; `conference` (null for the final only); `top`, `bottom`: `SlotSide`; `game`: `CupGame` / null `accent`: `SlotAccent` / null, added when served ([ADR 0072](../adr/0072-resolved-team-colors-in-the-playoffs-and-cup-feeds.md)). |
| `SlotAccent`     | `top`, `bottom`: hex / null: the resolved color of each side; the smaller seed goes first in the pair rule, then the home side of the game, then the top side; null for a side with no team or no identity ([ADR 0072](../adr/0072-resolved-team-colors-in-the-playoffs-and-cup-feeds.md)) |
| `SlotId`         | `east-qf-1`, `east-qf-2`, `east-sf`, `final`, `west-sf`, `west-qf-1`, `west-qf-2`                                                                                        |
| `SlotSide`       | `label`: `SlotLabel`; `rule`: `SlotRule`; `known`; `team`: `Opponent` / null; `projected`: `Projection` / null (never both a team and a projection); `standing`: `SideStanding` / null (set only with a team) |
| `SideStanding`   | `seed` (1 to 4, 4 is the wild card, null for any other team; rule 9); `group`: `CupGroupName` / null; `wins`, `losses` (the team's conference table row)                               |
| `SlotLabel`      | `key`: `SlotLabelKey` (`seed`, `wild_card`, `quarterfinal_winner`, `semifinal_winner`); `conference`; `seed` (1 to 3, null); `quarterfinal` (1 to 2, null)                |
| `SlotRule`       | `best_group_winner`, `second_best_group_winner`, `third_best_group_winner`, `best_non_winner`, `quarterfinal_winner`, `semifinal_winner`                                 |
| `Projection`     | `team`: `Opponent`, `wins`, `losses`: the team that leads today, drawn as "Currently XXX (W-L)"                                                                          |
| `GameCup`        | `stage`: `CupRound`: the mark on the games feed and the game detail feed                                                                          |
| `TeamCup`        | `group`: `CupGroupName`, `wins`, `losses`: the mark on the team feed                                                                                                      |

`PerGameDifferential`, `TotalDifferential`, `Streak` and `Opponent` are as in
the [standings feed](standings.md), the [team feed](team.md) and the
[games feed](games.md).

## Rules that live in the code

1. **Teams.** A team's name and city come from the 30 schedules, where every
   league team appears as an opponent. A team no schedule shows has a null name
   and city. A name read from a team schedule is the team's name; when the
   schedule sends none, it is the display name without the location and one
   space it starts with, or the whole display name when it does not start with
   them or nothing but spaces is left; with neither, the name is null. An empty
   string counts as absent.
2. **Games.** A Cup game is a schedule game whose note names a round. It is read
   from both teams' schedules and listed once, by game id: home is the team
   whose view is home. `status` is `final` when the game is completed, `live`
   while in progress, `postponed` when over but not completed, and `scheduled`
   otherwise. `winner` is the side with more points when final. `date` is the
   US Eastern date. `neutralSite` is true for the semifinals and the
   championship; `countsInStandings` is false for the championship only.
   `score` is set only for a final game. It is null while scheduled, live or
   postponed, because the schedules carry scores only for completed games.
   `period` is the last period of a final game as the schedule reports it, and
   null when the game is not final or the schedule sends none.
   `detailAvailable` is set when the feed is served, from the games of the days
   shown, and is false in the stored file.
3. **Drawn.** `drawn` is true when every group has teams. Before that every
   group has empty `teams` and `rows`, the wild card tables are empty and the
   stage is `draw`.
4. **Group games.** A group game belongs to a group when both teams are in it.
   `gamesFinal` counts its final games and `final` is `gamesFinal == 10`.
   `groupGamesPlayed` is the sum of the groups' `gamesFinal`.
5. **A round is final** when it has all its games (group 60, quarterfinals 4,
   semifinals 2, championship 1) and every one is final. A round with no game
   or fewer than its full count is not final.
6. **Stage.** `draw` when no table has rows. `group` when there are rows and
   either no quarterfinal is scheduled or the group round is not final. Then the
   earliest of `quarterfinals`, `semifinals` and `championship` that is not
   final, and `complete` once the championship is final.
7. **Stages.** The dates are the first and last US Eastern date of the round's
   games, null with no game. Rounds before the current stage are `complete`,
   the current one is `in_progress`, the next is `next` and the rest are
   `upcoming`. Before the draw the group round is `next`.
8. **Group rows** keep the table's order. `position` is the table's seed (0 or
   none is null). `gamesBehind` is the table's text with one decimal and a dash
   is null. The differentials are signed (`+` and the minus sign U+2212, zero
   has no sign): the per game value to one decimal, the total to a whole
   number. `home`, `away` and `overtime` are kept only when they are records
   such as `2-1`. `tag` comes from the clinch letter only: `y` is `won_group`,
   `x` is `wild_card`, `e` is `eliminated`; an unknown letter is null and is
   logged with the team code.
9. **Seeds.** Seeds 1 to 3 of a conference are its group winners (each group's
   `won_group` row, else its leader by table position) ranked by group win
   percentage, then point differential, then points scored, then table order;
   the wild card is the `wild_card` row, else the best other row by the same
   ranking ([ADR 0087](../adr/0087-cup-seeds-from-the-tiebreakers.md)). The
   table's row order is not a seed order, and its `position` is the team's rank
   in its group.
10. **Wild card.** Per conference, East then West: the conference table's rows
    other than the three group winners of rule 9: the wild card first, then by
    the ranking of rule 9, ranked from 1. `group` is the team's group.
11. **Bracket.** The 7 slots in `SlotId` order. Unscheduled sides carry these
    labels and rules:
    - Quarterfinal 1: top is seed 1 (`best_group_winner`), bottom is the wild
      card (`best_non_winner`).
    - Quarterfinal 2: top is seed 2 (`second_best_group_winner`), bottom is
      seed 3 (`third_best_group_winner`).
    - Semifinal: top is the winner of quarterfinal 1, bottom the winner of
      quarterfinal 2 (`quarterfinal_winner`).
    - Final: top is the East semifinal winner, bottom the West semifinal winner
      (`semifinal_winner`).
12. **Quarterfinal sides.** While the group round is not final and the table has
    rows, `projected` is the seed's team with its record and `known` is false.
    Once the group round is final, `known` is true, `team` is the seed's team
    and `projected` is null.
13. **Semifinal and final sides.** `known` is true and `team` is the winner when
    the feeder slot's game is final.
14. **Scheduled games.** A quarterfinal goes to its conference (from the draw),
    to `qf-1` when one of its teams is the conference's seed 1 or wild card
    (rule 9), and to `qf-2` otherwise. A semifinal goes to its conference's `sf`, and the
    championship to `final`. A scheduled slot has `game` set, its sides' `team`
    from the game and `projected` null. `top` is the game's team that matches the
    top feeder (the seed, the quarterfinal 1 winner, the East team), else the
    home team. Two games in one slot, or a knockout team outside the draw, fail
    the build.
15. **Games list.** `days` by date, games by start time then id. Knockout slots
    with no game add nothing.
16. **Champion.** When `complete`, the winner of the championship.
17. **Standing.** A side with a team carries its conference table row as
    `standing`: `seed` is the team's seed of rule 9, 1 to 4, and null for any other team; `group` is the
    team's group from the draw; `wins` and `losses` are the row's. A team in no
    table row has none, and a projected side has none (its record is in
    `projected`).
18. **Defending champion.** The `champion` of the previous season's stored past
    Cup feed, copied as stored (name, city, `seasonCode` and `historical`; logo
    and colors are added when the feed is served, ADR 0068). It is null when there
    is no previous Cup, when that feed is missing, or when it has no champion. A
    failure there never fails the feed (ADR 0064).

The note of a game maps to its round:

| Note                      | Round           |
| ------------------------- | --------------- |
| `NBA Cup - Group Play`    | `group`         |
| `NBA Cup - Quarterfinals` | `quarterfinals` |
| `NBA Cup - Semifinals`    | `semifinals`    |
| `NBA Cup Championship`    | `championship`  |
| `NBA In-Season Tournament - Group Play`    | `group`         |
| `NBA In-Season Tournament - Quarterfinals` | `quarterfinals` |
| `NBA In-Season Tournament - Semifinals`    | `semifinals`    |
| `NBA In-Season Tournament Championship`    | `championship`  |

The last three are the first edition's notes (2023-24). Notes are read in any
letter case. Any other note is not a Cup game. The `cup` mark of the games, game detail and
team feeds uses the same round values.

The two Cup settings must return these payloads:

- `CUP_GROUP_URL` (with `{season}` and `{group}`): the teams collection of a
  group, an object with `items`, each `{"$ref": ...}` whose path has the
  provider's team id after `teams`. Links are never followed.
- `CUP_GROUP_STANDINGS_URL` (with `{season}` and `{group}`): the Cup table, an
  object with `name` (`inseason`) and `standings`, each row with a team link and
  `records`. The record of type `inseason` holds the `wins` and `losses` stats
  (required) and `playoffSeed`, `gamesBehind`, `differential`,
  `pointDifferential`, `pointsFor`, `pointsAgainst`, `streak`, `OTWins`,
  `OTLosses` and `clincher` (optional); the records of type `home` and `road`
  hold those records. A group id is fixed in the backend; the teams in a group
  change each season.

Edge cases: before the draw, a draw with no table rows, a round with fewer games
than its full count, a team no schedule shows, a row with only wins and losses,
and a row with no clinch are all valid.

## Refresh behavior

- The only id is `league`; the feed is stored at `feeds/cup/league.json`.
- Nothing is built without a request: no job and no startup builds the feed.
- The season is the end year of the latest roster the stars job fetched. When
  none was fetched and nothing is stored, the endpoint answers 503.
- Built on request under rule G of [`docs/source-rules.md`](../source-rules.md)
  and expiring as its table says: when any Cup game has a final time plus 1 hour
  after the build, and in any case 7 days after the build. Once the championship
  is final the feed is kept while its season is the current one, and expires
  under the normal rules when the season changes.
- The sources read are the teams and the table of each of the 6 groups, the table
  of each of the 2 conferences and the season schedule of the 30 teams, through
  the source cache. A schedule is fresh for 24 hours, and for 1 hour for a team
  with a game today in the games job's shown games (for every team before the
  job's first run). The build is under a read budget of 44 that counts reads only: a rate-limited
  read fails as an ordinary one
  ([ADR 0066](../adr/0066-cut-read-amplification-of-on-demand-builds.md)).
- The past Cup feed of the season before is built first when missing (retried
  after 10 minutes when it failed) and keeps its own read budget of 44; the
  current build's budget of 44 is unchanged.
- A failed group or conference read fails the build. A failed schedule read, a
  rate-limited one included, is skipped only when every drawn team still has its 4 group games among the
  schedules read and no knockout game can exist yet; otherwise the build fails.
  A knockout game can exist once any group row has a `won_group` or `wild_card`
  tag, or the group round is final among the schedules read.
- A failed build keeps the stored feed and is listed under `feeds` in `/health`;
  it is not retried for 10 minutes on request.
- The feed is never deleted.
- The builder is `build_cup_feed` and the feed kind is `CupFeeds`, both in
  `api/app/jobs/cup_feed.py`.

## Endpoint

- `GET /feeds/cup.json` serves the feed through the on-demand cache with
  `Cache-Control: public, max-age=10` and an `ETag`.
- It responds 304 with no body when `If-None-Match` matches the current `ETag`.
- It responds 503 with `{"detail": ...}` after a failed read with nothing
  stored, before the season is known, and when the request's 20 seconds end
  before a missing feed is built.
- A stale stored feed is served at once and rebuilt in the background.
- Every feed request records presence.

## Season feed

The Cup of a past season ([ADR 0045](../adr/0045-season-competition-feeds.md)),
served at `/feeds/seasons/{season}/cup.json`, with the same schema and models as
the feed above. `{season}` is the end year of the season, from 2024 to the
current season.

- The current season serves the feed above: same stored file, body, ETag and
  expiry.
- A past season reads the same sources with the season value, and the schedules
  by provider id first, under a read budget of 44 source reads
  ([ADR 0058](../adr/0058-bounded-past-competition-reads.md)): 6 group team
  reads, 6 group tables, 2 conference tables and the 30 team schedules. It reads
  no calendar, no scoreboard day and no game detail. At most four reads are in
  flight at once, with no pause; a read past the budget, and a 429 or 503, fail
  the build with a logged reason and nothing stored. It must build as `complete`,
  or the build fails and nothing is stored. `detailAvailable` is false. The
  league sides are named from the names the 30 schedules give the teams (read as in rule 1), with
  `seasonCode` and `historical` ([ADR 0054](../adr/0054-historical-sides-and-past-pages.md),
  [ADR 0058](../adr/0058-bounded-past-competition-reads.md)).
- A past feed reads the stored feed of the season before with no build and no
  read, so its `defendingChampion` is null when that feed was not stored when it
  was built, and stays null while the feed is kept (as the All-Star previous
  edition, [ADR 0058](../adr/0058-bounded-past-competition-reads.md)).
- The two quarterfinals of a conference are placed by start time, then id (the
  seeds they were drawn by are not known), and each side's label is a `seed`
  label with a null `seed`; a third quarterfinal in a conference fails the build
  ([ADR 0053](../adr/0053-season-level-rules-for-past-seasons.md)).
- Refresh: built on request, stored at `feeds/season-cup/{season}.json`, kept for
  good (rule G of [`docs/source-rules.md`](../source-rules.md)):
  deleted when not served in 90 days and rebuilt on its next request ([ADR 0063](../adr/0063-bounded-state-and-kept-feeds.md)),
  and rebuilt on its next request when its `buildVersion` is not the current one. A failed build with nothing stored is retried after 10
  minutes.
- The kind is `SeasonCupFeeds` in `api/app/jobs/season_cup_feed.py`.
- Endpoint: it serves with `Cache-Control: public, max-age=10` and an `ETag`, and
  responds 304 for a matching `If-None-Match`. It responds 404 with no source
  request for a season that is not four digits, is before 2024 or is after the
  current season. It responds 503 while the current season is not known, after a
  failed read with nothing stored, and when the request's 20 seconds end before a
  missing feed is built.
