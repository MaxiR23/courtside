# api/app/jobs/team_identity.py
#
# The team identities of the feeds and the hero accent rule (ADR 0068).
#
# identity_of makes a team's identity (logo and colors with their "#") from its team
# info. with_identities puts the identities on every league team object of a feed:
# an Opponent, or any feed model that declares a logo field (a standings row, a
# search team, the root of a team feed, a player's team, an All-Star league team).
# It finds them by their fields, so no section's model is imported here. It runs
# when a feed is served, never when it is built, so a kept feed picks up a new logo
# with no rebuild.
#
# identified applies the rules to one object, by its code. A guest, an object with
# no code, an unknown code and a historical object get no logo. An object with a
# season code and no historical flag (a past player's team) cannot tell whether
# the team was renamed, so it is treated as historical. Colors are set only on a
# model whose colors field is optional (an Opponent, a player's team, a search
# player's team); a model that requires colors keeps the colors it was built with,
# and the identity's logo is the only thing it gains.
#
# game_accent gives the color each side of a game shows in the hero. A side shows
# its primary color unless that color is too dark, then its secondary. If the
# away color is then too close to the home color, away shows its secondary. The
# distance is measured in OKLab. A side with no colors has no accent.
#
# team_colors and code_colors find the identity colors of a team object and of a plain
# code; resolved_color gives one side's color; pair_colors is the pair rule above, which
# game_accent calls (ADR 0072 reuses them for the playoffs, Finals and Cup feeds).
#
# ink_of gives the ink drawn on a team's primary color when a seasonal header is painted
# with it: dark when the primary's WCAG relative luminance is above 0.179, else light
# (ADR 0089). It runs when a feed is served, like resolved_color.
#
# with_identities also gives each season row of a player feed one logo per team: the
# identity's logo of a team only when the row's season code for it equals the team's
# code (today's code); null for a historical, unknown or unidentified team (ADR 0070).
#
# SEE: docs/design-team-identity.md, docs/adr/0068-shared-team-identity-and-hero-accents.md,
# docs/adr/0070-team-logos-in-the-player-career-rows.md,
# docs/adr/0072-resolved-team-colors-in-the-playoffs-and-cup-feeds.md,
# docs/adr/0089-champion-paint.md, api/app/jobs/team_names.py

import math
from collections.abc import Mapping
from typing import Any

from pydantic import BaseModel

from app.feeds.base import Ink
from app.feeds.games import GameAccent
from app.feeds.opponent import Opponent, TeamColors, TeamLogo
from app.feeds.player import SeasonRow
from app.sources.team_info import TeamInfo, secondary_color
from app.storage.state import TeamIdentity

# A color darker than this lightness (OKLab L) is replaced by the secondary.
LIGHTNESS_FLOOR = 0.36
# Two sides closer than this distance (OKLab) are told apart by the secondary.
DISTANCE_FLOOR = 0.12
# Above this relative luminance dark ink contrasts more than light (WCAG).
INK_LUMINANCE = 0.179

Lab = tuple[float, float, float]


def identity_of(code: str, info: TeamInfo) -> TeamIdentity:
    """The identity of a team: its logo and its colors with their "#"."""
    return TeamIdentity(
        code=code,
        logo=info.logo,
        colors=TeamColors(primary=f"#{info.color}", secondary=secondary_color(info)),
    )


def _is_team_object(value: object) -> bool:
    return isinstance(value, Opponent) or (
        isinstance(value, BaseModel) and "logo" in type(value).model_fields
    )


def _is_historical(team: BaseModel) -> bool:
    fields = type(team).model_fields
    if "historical" in fields:
        return bool(getattr(team, "historical", False))
    return getattr(team, "season_code", None) is not None


def _identity(
    team: BaseModel, identities: Mapping[str, TeamIdentity]
) -> TeamIdentity | None:
    code = getattr(team, "code", None)
    return (
        None
        if getattr(team, "guest", False) or code is None or _is_historical(team)
        else identities.get(str(code))
    )


def team_colors(
    team: BaseModel | None, identities: Mapping[str, TeamIdentity]
) -> TeamColors | None:
    """The identity colors of a team object, by the rules of identified; null for no
    team, a guest, a historical object and a code with no identity."""
    if team is None:
        return None
    identity = _identity(team, identities)
    return None if identity is None else identity.colors


def code_colors(
    code: str | None,
    season_code: str | None,
    identities: Mapping[str, TeamIdentity],
) -> TeamColors | None:
    """The identity colors of a plain team code; null for no code, a season code that
    differs from the code (a renamed team, ADR 0070) and an unknown code."""
    if code is None or (season_code is not None and season_code != code):
        return None
    identity = identities.get(code)
    return None if identity is None else identity.colors


def identified[T: BaseModel](team: T, identities: Mapping[str, TeamIdentity]) -> T:
    """The team object with the logo (and the colors, where its model leaves them
    optional) of its identity; null for a guest, a historical object and a code
    with no identity."""
    fields = type(team).model_fields
    identity = _identity(team, identities)
    update: dict[str, Any] = {"logo": None if identity is None else identity.logo}
    if "colors" in fields and not fields["colors"].is_required():
        update["colors"] = None if identity is None else identity.colors
    return team.model_copy(update=update)


def season_logos(
    row: SeasonRow, identities: Mapping[str, TeamIdentity]
) -> list[TeamLogo | None]:
    """The logo of each team of a season row: its identity's, only when the row's
    season code is today's code; null for a historical or unknown season code and
    for a team with no identity."""
    codes = row.season_codes or [None] * len(row.teams)
    logos: list[TeamLogo | None] = []
    for team, code in zip(row.teams, codes, strict=True):
        identity = identities.get(team) if code == team else None
        logos.append(None if identity is None else identity.logo)
    return logos


def _stamped(value: Any, identities: Mapping[str, TeamIdentity]) -> Any:
    if isinstance(value, BaseModel):
        if _is_team_object(value):
            value = identified(value, identities)
        if isinstance(value, SeasonRow):
            value = value.model_copy(update={"logos": season_logos(value, identities)})
        return value.model_copy(
            update={
                name: _stamped(getattr(value, name), identities)
                for name in type(value).model_fields
            }
        )
    if isinstance(value, list):
        return [_stamped(item, identities) for item in value]
    return value


def with_identities[M: BaseModel](
    model: M, identities: Mapping[str, TeamIdentity]
) -> M:
    """The model with the identity put on every league team object in it, the root
    included, validated again."""
    stamped = _stamped(model, identities)
    return type(model).model_validate(stamped.model_dump(by_alias=False))


def _linear(channel: int) -> float:
    value = channel / 255
    return value / 12.92 if value <= 0.04045 else ((value + 0.055) / 1.055) ** 2.4


def oklab(color: str) -> Lab:
    """The OKLab coordinates (L, a, b) of a color written "#rrggbb"."""
    r, g, b = (_linear(int(color[i : i + 2], 16)) for i in (1, 3, 5))
    cone_l = (0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b) ** (1 / 3)
    cone_m = (0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b) ** (1 / 3)
    cone_s = (0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b) ** (1 / 3)
    return (
        0.2104542553 * cone_l + 0.7936177850 * cone_m - 0.0040720468 * cone_s,
        1.9779984951 * cone_l - 2.4285922050 * cone_m + 0.4505937099 * cone_s,
        0.0259040371 * cone_l + 0.7827717662 * cone_m - 0.8086757660 * cone_s,
    )


def _luminance(color: str) -> float:
    """The WCAG relative luminance of a color written "#rrggbb"."""
    r, g, b = (_linear(int(color[i : i + 2], 16)) for i in (1, 3, 5))
    return 0.2126 * r + 0.7152 * g + 0.0722 * b


def ink_of(colors: TeamColors | None) -> Ink | None:
    """The ink drawn on a team's primary color: dark when its WCAG relative luminance is
    above 0.179, else light; null for no colors (ADR 0089)."""
    if colors is None:
        return None
    return Ink.DARK if _luminance(colors.primary) > INK_LUMINANCE else Ink.LIGHT


def _resolved(colors: TeamColors) -> str:
    """The primary color, or the secondary when the primary is too dark."""
    if colors.secondary is not None and oklab(colors.primary)[0] < LIGHTNESS_FLOOR:
        return colors.secondary
    return colors.primary


def resolved_color(colors: TeamColors | None) -> str | None:
    """The color a side shows: its primary, or its secondary when too dark; null for
    no colors."""
    return None if colors is None else _resolved(colors)


def pair_colors(
    first: TeamColors | None, second: TeamColors | None
) -> tuple[str | None, str | None]:
    """The resolved colors of two sides, first and second. The second takes its
    secondary when its color is too close to the first's."""
    first_color = None if first is None else _resolved(first)
    second_color = None if second is None else _resolved(second)
    if (
        second is not None
        and second.secondary is not None
        and second_color == second.primary
        and first_color is not None
        and second_color is not None
        and math.dist(oklab(second_color), oklab(first_color)) < DISTANCE_FLOOR
    ):
        second_color = second.secondary
    return first_color, second_color


def game_accent(away: Opponent, home: Opponent) -> GameAccent:
    """The hero color of each side of a game."""
    home_color, away_color = pair_colors(home.colors, away.colors)
    return GameAccent(away=away_color, home=home_color)
