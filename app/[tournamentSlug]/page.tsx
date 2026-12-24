import { TournamentCoverEditor } from "@/components/public/tournament-cover-editor";
import { isTenantAdmin } from "@/lib/auth";
import { coverPosition } from "@/lib/tournament-cover";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowRight,
  BarChart3,
  CalendarClock,
  CircleDot,
  Flame,
  GitBranch,
  MapPin,
  Medal,
  Radio,
  ShieldCheck,
  Trophy,
  Users,
  Wallet,
} from "lucide-react";
import { createClient } from "@/utils/supabase/server";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Crest } from "@/components/ui/crest";
import { MatchStatusBadge, TournamentStatusBadge } from "@/components/ui/status-badge";
import { LiveClock } from "@/components/public/live-clock";
import { LiveMatchRefresher } from "@/components/public/live-match-refresher";
import { EVENT_LABEL, LIVE_STATUSES, MATCH_STATUS_LABEL, TOURNAMENT_FORMATS } from "@/lib/constants";
import { getMatchClock } from "@/lib/match-clock";
import { formatDate, formatMoney, formatTime, pluralize } from "@/lib/utils";
import type { MatchEventType, TeamRow } from "@/lib/database.types";

export const dynamic = "force-dynamic";

function eventTone(type: MatchEventType): string {
  if (type === "GOAL" || type === "PENALTY_GOAL" || type === "OWN_GOAL") return "bg-emerald-400";
  if (type === "YELLOW_CARD" || type === "SECOND_YELLOW_RED" || type === "DIRECT_RED") {
    return "bg-amber-400";
  }
  return "bg-sky-400";
}

export default async function TournamentHomePage({
  params,
}: {
  params: Promise<{ tournamentSlug: string }>;
}) {
  const { tournamentSlug } = await params;
  const supabase = await createClient();

  const { data: tournament } = await supabase
    .from("tournaments")
    .select("*")
    .eq("slug", tournamentSlug)
    .maybeSingle();

  if (!tournament) notFound();

  const base = `/${tournament.slug}`;

  const [{ data: teams }, { data: matches }, { data: tenant }, { data: auth }] = await Promise.all([
    supabase
      .from("teams")
      .select("*")
      .eq("tournament_id", tournament.id)
      .eq("registration_status", "APPROVED")
      .order("name"),
    supabase.from("matches").select("*").eq("tournament_id", tournament.id),
    supabase
      .from("public_tenants")
      .select("id, name, slug, primary_color")
      .eq("id", tournament.tenant_id)
      .maybeSingle(),
    supabase.auth.getUser(),
  ]);

  const canEdit = auth.user && tenant && await isTenantAdmin(supabase, tournament.tenant_id, auth.user.id, tournament.id);

  const approvedTeams: TeamRow[] = teams ?? [];
  const teamById = new Map(approvedTeams.map((team) => [team.id, team]));
  const fixtures = matches ?? [];

  const teamIds = approvedTeams.map((team) => team.id);

  const [{ data: players }, { data: stages }] = await Promise.all([
    teamIds.length
      ? supabase
          .from("players")
          .select("id, team_id, full_name, goals_count, assists_count, jersey_number, position")
          .in("team_id", teamIds)
          .order("goals_count", { ascending: false })
          .limit(8)
      : Promise.resolve({ data: [] }),
    supabase
      .from("stages")
      .select("id, name, stage_type, sequence_order, qualifiers_count")
      .eq("tournament_id", tournament.id)
      .order("sequence_order"),
  ]);

  const stageList = stages ?? [];
  const groupStage = stageList.find((stage) => stage.stage_type === "GROUP");

  const { data: standings } = groupStage
    ? await supabase
        .from("standings")
        .select("*")
        .eq("stage_id", groupStage.id)
        .order("points", { ascending: false })
        .order("goal_difference", { ascending: false })
        .limit(6)
    : { data: [] };

  const live = fixtures.filter((match) => LIVE_STATUSES.includes(match.status));
  const completedCount = fixtures.filter((match) => match.status === "COMPLETED").length;
  const completed = fixtures
    .filter((match) => match.status === "COMPLETED")
    .sort((a, b) => new Date(b.kickoff_time).getTime() - new Date(a.kickoff_time).getTime())
    .slice(0, 4);
  const upcoming = fixtures
    .filter((match) => match.status === "SCHEDULED")
    .sort((a, b) => new Date(a.kickoff_time).getTime() - new Date(b.kickoff_time).getTime())
    .slice(0, 4);

  const goals = fixtures
    .filter((match) => match.status === "COMPLETED")
    .reduce((sum, match) => sum + match.home_score + match.away_score, 0);
  const scored = (players ?? []).filter((player) => player.goals_count > 0);

  const featured = live[0] ?? upcoming[0] ?? completed[0] ?? null;
  const featuredIsLive = featured ? LIVE_STATUSES.includes(featured.status) : false;
  const featuredHome = featured?.home_team_id ? teamById.get(featured.home_team_id) : null;
  const featuredAway = featured?.away_team_id ? teamById.get(featured.away_team_id) : null;

  let featuredVenue: string | null = null;
  let featuredEvents: {
    id: string;
    minute: number;
    event_type: MatchEventType;
    label: string;
    player_name: string | null;
    team_short: string | null;
  }[] = [];

  if (featured) {
    const [{ data: venueRow }, { data: eventRows }] = await Promise.all([
      featured.venue_id
        ? supabase.from("venues").select("name").eq("id", featured.venue_id).maybeSingle()
        : Promise.resolve({ data: null }),
      supabase
        .from("match_events")
        .select("id, minute, event_type, player_id, team_id")
        .eq("match_id", featured.id)
        .order("minute", { ascending: false })
        .limit(3),
    ]);

    featuredVenue = venueRow?.name ?? null;

    const rows = eventRows ?? [];
    const playerIds = Array.from(
      new Set(rows.map((row) => row.player_id).filter(Boolean) as string[]),
    );
    const { data: eventPlayers } = playerIds.length
      ? await supabase.from("players").select("id, full_name").in("id", playerIds)
      : { data: [] as { id: string; full_name: string }[] };
    const nameById = new Map((eventPlayers ?? []).map((player) => [player.id, player.full_name]));
    const shortById = new Map(
      [featuredHome, featuredAway]
        .filter(Boolean)
        .map((team) => [team!.id, team!.short_name as string]),
    );

    featuredEvents = rows.map((row) => ({
      id: row.id,
      minute: row.minute,
      event_type: row.event_type,
      label: EVENT_LABEL[row.event_type],
      player_name: row.player_id ? (nameById.get(row.player_id) ?? null) : null,
      team_short: shortById.get(row.team_id) ?? null,
    }));
  }

  const hasBracket = tournament.format !== "LEAGUE";

  const places = Math.max(0, tournament.max_teams - approvedTeams.length);
  const registration = tournament.status === "REGISTRATION_OPEN";
  const open = registration && places > 0;
  const beforeKickoff = !live.length && !completed.length;
  const primary = "bg-emerald-300 text-emerald-950 hover:bg-emerald-200";
  const secondary = "border-white/35 bg-slate-950/25 text-white hover:bg-white/15 hover:text-white";
  const featuredClock =
    featured && featuredIsLive ? await getMatchClock(featured.id) : null;

  return (
    <div>
      <LiveMatchRefresher tournamentId={tournament.id} />
      {/* Hero */}
      <section className="competition-hero relative overflow-hidden bg-slate-950 text-white">
        {tournament.banner_url ? (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={tournament.banner_url}
              alt=""
              className="absolute inset-0 h-full w-full object-cover"
              style={{ objectPosition: coverPosition(tournament.banner_url) }}
            />
            <div className="absolute inset-0 bg-gradient-to-r from-slate-950/90 via-slate-950/70 to-slate-950/40" />
          </>
        ) : (
          <>
            <div className="stadium absolute inset-0" aria-hidden />
            <div
              className="absolute -right-20 -top-24 h-72 w-72 rounded-full opacity-20 blur-3xl"
              style={{ backgroundColor: tenant?.primary_color ?? "#10B981" }}
              aria-hidden
            />
          </>
        )}

        <div className="container relative py-6 sm:py-9 lg:py-11">
          <div className="competition-intro grid min-w-0 gap-5 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] lg:items-center lg:gap-8">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                {canEdit && tenant && (
                  <TournamentCoverEditor slug={tenant.slug} id={tournament.id} current={tournament.banner_url} />
                )}
                {registration && !open ? <Badge variant="dark">Registration full</Badge> : <TournamentStatusBadge status={tournament.status} />}
                <Badge variant="dark">{TOURNAMENT_FORMATS[tournament.format]}</Badge>
                {live.length ? (
                  <Badge variant="live" className="gap-1.5">
                    <span className="live-dot" /> {live.length} live
                  </Badge>
                ) : null}
              </div>

              <h1 className="mt-4 text-balance font-display text-4xl font-semibold leading-[1.05] tracking-tight sm:text-5xl">
                {tournament.name}
              </h1>

              <p className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-white/90">
                <span className="flex items-center gap-1.5">
                  <CalendarClock className="h-4 w-4" />
                  {formatDate(tournament.start_date)} — {formatDate(tournament.end_date)}
                </span>
                <span className="flex items-center gap-1.5">
                  <Users className="h-4 w-4" />
                  {approvedTeams.length} teams
                </span>
                <span className="flex items-center gap-1.5">
                  <Wallet className="h-4 w-4" />
                  Entry {formatMoney(tournament.registration_fee)}
                </span>
              </p>

              {tenant && <p className="mt-2 text-sm text-emerald-50/80">Organised by {tenant.name}</p>}
              <div className="mt-5 flex flex-wrap gap-3 max-sm:[&>a]:w-full">
                {open && (
                  <Button asChild size="lg" className={primary}>
                    <Link href={`${base}/register`}><Trophy /> Register your team</Link>
                  </Button>
                )}
                <Button asChild size="lg" variant={open ? "outline" : "default"} className={open ? secondary : primary}>
                  <Link href={`${base}/matches`}>
                    {live.length ? <Radio /> : <CalendarClock />}
                    {live.length ? "Follow live" : completed.length ? "Fixtures & results" : "View fixtures"}
                  </Link>
                </Button>
                {!open && (
                  <Button asChild size="lg" variant="outline" className={secondary}>
                    <Link href={`${base}/table`}><Medal /> View the table</Link>
                  </Button>
                )}
              </div>
            </div>

            <div className={featured?.status === "SCHEDULED" ? "min-w-0 lg:self-stretch" : "min-w-0"}>
              <div className="flex h-full flex-col overflow-hidden rounded-2xl border border-white/15 bg-slate-950/90 shadow-xl">
                <div className="flex items-center justify-between gap-2 border-b border-white/15 px-4 py-3 sm:px-5">
                  <span className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-white/80">
                    <Radio className="h-3.5 w-3.5 text-emerald-300" />
                    {featuredIsLive
                      ? "Live match"
                      : featured?.status === "COMPLETED"
                        ? "Latest result"
                        : featured
                          ? "Next up"
                          : "Match centre"}
                  </span>
                  {featuredIsLive ? (
                    <Badge variant="live" className="gap-1.5">
                      <span className="live-dot" /> LIVE
                    </Badge>
                  ) : featured ? (
                    <Badge variant="dark" className="whitespace-nowrap uppercase tracking-wide">{MATCH_STATUS_LABEL[featured.status]}</Badge>
                  ) : (
                    <Badge variant="dark">Fixtures pending</Badge>
                  )}
                </div>

                {featured ? (
                  <div className="flex flex-1 flex-col justify-between gap-3 p-4 sm:px-5">
                    <p className="truncate text-center text-[11px] font-semibold uppercase tracking-[0.22em] text-white/80">
                      {featured.round_name}
                    </p>

                    <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
                      <div className="flex min-w-0 flex-col items-center gap-2 text-center">
                        <Crest
                          name={featuredHome?.name ?? "To be decided"}
                          logoUrl={featuredHome?.logo_url}
                          color={featuredHome?.home_kit_color ?? "#475569"}
                          size="lg"
                        />
                        <span className="max-w-full truncate text-sm font-semibold">
                          {featuredHome?.short_name ?? "TBD"}
                        </span>
                      </div>

                      <div className="shrink-0 text-center">
                        {featured.status === "SCHEDULED" ? (
                          <>
                            <p className="font-display text-4xl font-semibold tabular-nums">
                              {formatTime(featured.kickoff_time)}
                            </p>
                            <p className="mt-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-emerald-300">
                              {formatDate(featured.kickoff_time)}
                            </p>
                          </>
                        ) : (
                          <>
                            <p className="font-display text-5xl font-semibold tabular-nums">
                              {featured.home_score}
                              <span className="mx-2 text-white/30">–</span>
                              {featured.away_score}
                            </p>
                            <p className="mt-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-emerald-300">
                              {featuredIsLive ? MATCH_STATUS_LABEL[featured.status] : "Full time"}
                            </p>
                            <div className="mt-1 flex justify-center">
                              <LiveClock
                                matchId={featured.id}
                                initial={featuredClock}
                                variant="minute"
                                className="text-emerald-300"
                              />
                            </div>
                            {featured.home_penalties !== null &&
                            featured.away_penalties !== null ? (
                              <p className="mt-0.5 text-[10px] text-white/80">
                                {featured.home_penalties}–{featured.away_penalties} on penalties
                              </p>
                            ) : null}
                          </>
                        )}
                      </div>

                      <div className="flex min-w-0 flex-col items-center gap-2 text-center">
                        <Crest
                          name={featuredAway?.name ?? "To be decided"}
                          logoUrl={featuredAway?.logo_url}
                          color={featuredAway?.home_kit_color ?? "#0284C7"}
                          size="lg"
                        />
                        <span className="max-w-full truncate text-sm font-semibold">
                          {featuredAway?.short_name ?? "TBD"}
                        </span>
                      </div>
                    </div>

                    {featuredEvents.length > 0 && (
                      <div className="space-y-2">
                        {featuredEvents.map((event) => (
                          <div
                            key={event.id}
                            className="flex items-center gap-3 rounded-lg border border-white/10 bg-white/[0.04] px-3 py-2"
                          >
                            <span className="w-8 shrink-0 font-display text-xs font-semibold text-white/80">
                              {event.minute}&apos;
                            </span>
                            <span
                              className={`h-1.5 w-1.5 shrink-0 rounded-full ${eventTone(event.event_type)}`}
                            />
                            <span className="min-w-0 truncate text-xs text-white/70">
                              {event.label}
                              {event.player_name ? ` — ${event.player_name}` : ""}
                            </span>
                            {event.team_short ? (
                              <span className="ml-auto shrink-0 text-[10px] font-semibold uppercase tracking-wide text-white/80">
                                {event.team_short}
                              </span>
                            ) : null}
                          </div>
                        ))}
                      </div>
                    )}

                    <div className="flex items-center justify-between gap-3 border-t border-white/10 pt-3 text-xs text-white/80">
                      <span className="flex min-w-0 items-center gap-1.5">
                        <MapPin className="h-3 w-3 shrink-0 text-emerald-300" />
                        <span className="truncate">
                          {featuredVenue ?? "Venue to be confirmed"}
                        </span>
                      </span>
                      <Link
                        href={`${base}/matches/${featured.id}`}
                        className="flex shrink-0 items-center gap-1 font-semibold text-emerald-300 hover:text-emerald-200"
                      >
                        Match centre
                        <ArrowRight className="h-3 w-3" />
                      </Link>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3 p-4 sm:p-5">
                    <p className="font-display text-xl font-semibold">
                      {registration ? (open ? pluralize(places, "place") + " available" : "All places filled") : "Awaiting fixtures"}
                    </p>
                    {registration && (
                      <div className="space-y-2">
                        <div className="flex justify-between gap-2 text-sm text-emerald-50">
                          <span>Approved teams</span>
                          <strong className="tabular-nums">{approvedTeams.length} / {tournament.max_teams}</strong>
                        </div>
                        <div className="h-1.5 overflow-hidden rounded-full bg-white/20" aria-hidden>
                          <div className="h-full rounded-full bg-emerald-300" style={{width: `${100 * approvedTeams.length / Math.max(1, tournament.max_teams)}%`}} />
                        </div>
                      </div>
                    )}
                    <p className="text-sm leading-relaxed text-slate-200">The first fixture will appear here when the organiser publishes the draw.</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Section shortcuts */}
      <div className="container mt-6">
        <div className={`competition-shortcuts grid grid-cols-2 gap-3 lg:gap-4 ${hasBracket ? "md:grid-cols-5" : "sm:grid-cols-4"}`}>
          {[
            {
              href: `${base}/matches`,
              label: "Fixtures",
              hint: `${fixtures.length} matches`,
              icon: CalendarClock,
            },
            {
              href: `${base}/table`,
              label: "Table",
              hint: hasBracket ? "Standings" : "League standings",
              icon: Medal,
            },
            hasBracket
              ? {
                  href: `${base}/bracket`,
                  label: "Bracket",
                  hint: "Knockout path",
                  icon: GitBranch,
                }
              : null,
            {
              href: `${base}/teams`,
              label: "Teams",
              hint: `${approvedTeams.length} squads`,
              icon: Users,
            },
            {
              href: `${base}/stats`,
              label: "Stats",
              hint: "Scorers & cards",
              icon: BarChart3,
            },
          ]
            .filter(Boolean)
            .map((item) => {
              const link = item!;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className="group flex items-center gap-3 rounded-xl border bg-card px-4 py-3 shadow-sm transition-colors hover:border-primary/40 hover:bg-muted/40"
                >
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-emerald-700">
                    <link.icon className="h-4 w-4" />
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-semibold group-hover:text-primary">
                      {link.label}
                    </span>
                    <span className="block truncate text-[11px] text-muted-foreground">
                      {link.hint}
                    </span>
                  </span>
                </Link>
              );
            })}
        </div>
      </div>

      <div className="container mt-5 grid gap-5 pb-8">
        {open && beforeKickoff && (
          <section aria-labelledby="entry-guide" className="rounded-2xl border bg-card p-5 sm:p-6">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
              <h2 id="entry-guide" className="font-display text-2xl font-semibold">How to enter</h2>
              <Link href={`${base}/register`} className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline">
                Start registration <ArrowRight size={16} />
              </Link>
            </div>
            <ol className="grid gap-5 md:grid-cols-3 md:gap-8">
              {[
                ["Team details", "Enter your team name, short code and kit colours."],
                ["Squad list", `Add ${tournament.min_squad_size}–${tournament.max_squad_size} players with their jersey numbers and required documents.`],
                ["Organiser review", Number(tournament.registration_fee) > 0
                  ? `Upload proof of the ${formatMoney(tournament.registration_fee)} entry fee and submit your team for approval.`
                  : "Submit your squad for approval. There is no entry fee."],
              ].map(([title, body], index) => (
                <li key={title} className="flex items-start gap-3">
                  <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-primary-soft font-display font-semibold text-primary">0{index + 1}</span>
                  <div>
                    <h3 className="font-semibold">{title}</h3>
                    <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{body}</p>
                  </div>
                </li>
              ))}
            </ol>
          </section>
        )}
        {(completed.length > 0 || upcoming.length > 0 || scored.length > 0) && (
        <div className="competition-feed grid gap-4">
            {completed.length > 0 && <Card>
              <CardHeader className="flex-row items-center justify-between gap-3 p-5 pb-3">
                <CardTitle className="flex items-center gap-2 text-sm">
                  <CircleDot className="h-4 w-4 shrink-0 text-primary" /> Latest results
                </CardTitle>
                <Button asChild size="sm" variant="ghost" className="shrink-0">
                  <Link href={`${base}/matches?status=COMPLETED`}>
                    All <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </Button>
              </CardHeader>
              <CardContent className="space-y-2 p-5 pt-0">
                {completed.map((match) => {
                    const home = match.home_team_id ? teamById.get(match.home_team_id) : null;
                    const away = match.away_team_id ? teamById.get(match.away_team_id) : null;
                    return (
                      <Link
                        key={match.id}
                        href={`${base}/matches/${match.id}`}
                        title={`${home?.name ?? "TBD"} vs ${away?.name ?? "TBD"} · ${match.round_name}`}
                        className="grid min-h-11 grid-cols-[1fr_3rem_1fr_auto] items-center gap-1.5 rounded-lg border px-2.5 text-xs transition-colors hover:bg-muted/60"
                      >
                        <span className="min-w-0 flex-1 truncate text-right font-medium">
                          {home?.short_name ?? "TBD"}
                        </span>
                        <span className="text-center rounded bg-slate-900 px-1.5 py-0.5 font-display font-semibold tabular-nums text-white">
                          {match.home_score}–{match.away_score}
                        </span>
                        <span className="min-w-0 flex-1 truncate font-medium">
                          {away?.short_name ?? "TBD"}
                        </span>
                        <span className="text-right text-[11px] tabular-nums text-muted-foreground">
                          {formatDate(match.kickoff_time)}
                        </span>
                      </Link>
                    );
                  })}
              </CardContent>
            </Card>}

            {upcoming.length > 0 && <Card>
              <CardHeader className="flex-row items-center justify-between gap-3 p-5 pb-3">
                <CardTitle className="flex items-center gap-2 text-sm">
                  <CalendarClock className="h-4 w-4 shrink-0 text-secondary" /> Coming up
                </CardTitle>
                <Button asChild size="sm" variant="ghost" className="shrink-0">
                  <Link href={`${base}/matches?status=SCHEDULED`}>
                    All <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </Button>
              </CardHeader>
              <CardContent className="space-y-2 p-5 pt-0">
                {upcoming.map((match) => {
                    const home = match.home_team_id ? teamById.get(match.home_team_id) : null;
                    const away = match.away_team_id ? teamById.get(match.away_team_id) : null;
                    return (
                      <Link
                        key={match.id}
                        href={`${base}/matches/${match.id}`}
                        title={`${home?.name ?? "TBD"} vs ${away?.name ?? "TBD"} · ${match.round_name}`}
                        className="grid min-h-11 grid-cols-[1fr_3rem_1fr_auto] items-center gap-1.5 rounded-lg border px-2.5 text-xs transition-colors hover:bg-muted/60"
                      >
                        <span className="min-w-0 flex-1 truncate text-right font-medium">
                          {home?.short_name ?? "TBD"}
                        </span>
                        <span className="text-center rounded border bg-muted px-1.5 py-0.5 font-display font-semibold tabular-nums">
                          {formatTime(match.kickoff_time)}
                        </span>
                        <span className="min-w-0 flex-1 truncate font-medium">
                          {away?.short_name ?? "TBD"}
                        </span>
                        <span className="text-right text-[11px] tabular-nums text-muted-foreground">
                          {formatDate(match.kickoff_time)}
                        </span>
                      </Link>
                    );
                  })}
              </CardContent>
            </Card>}
          {scored.length > 0 && <Card>
            <CardHeader className="flex-row items-center justify-between gap-3 p-5 pb-3">
              <CardTitle className="flex items-center gap-2 text-sm">
                <Flame className="h-4 w-4 shrink-0 text-rose-500" /> Golden boot
              </CardTitle>
              <Button asChild size="sm" variant="ghost" className="shrink-0">
                <Link href={`${base}/stats`}>
                  Stats <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </Button>
            </CardHeader>
            <CardContent className="space-y-2 p-5 pt-0">
              {scored.slice(0, 6).map((player, index) => {
                  const team = teamById.get(player.team_id);
                  return (
                    <div key={player.id} className="flex min-h-11 items-center gap-2.5">
                      <span className="w-4 shrink-0 text-center font-display text-[11px] font-bold text-muted-foreground">
                        {index + 1}
                      </span>
                      <Crest
                        name={team?.name ?? "Team"}
                        logoUrl={team?.logo_url}
                        color={team?.home_kit_color ?? "#94A3B8"}
                        size="sm"
                        className="h-6 w-6 rounded text-[9px]"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-semibold">{player.full_name}</p>
                        <p className="truncate text-[10px] text-muted-foreground">
                          {team?.short_name ?? "Team"} · #{player.jersey_number}
                        </p>
                      </div>
                      <div className="w-10 shrink-0 text-right">
                        <p className="font-display text-sm font-bold tabular-nums">
                          {player.goals_count}
                        </p>
                        <p className="text-[9px] uppercase tracking-wide text-muted-foreground">
                          goals
                        </p>
                      </div>
                    </div>
                  );
                })}
            </CardContent>
          </Card>}

        </div>
        )}
        {(!beforeKickoff || fixtures.length > 0) && (
        <div className={groupStage ? "grid items-start gap-5 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]" : "grid gap-5"}>
          {groupStage ? (
            <Card>
              <CardHeader className="flex-row items-center justify-between gap-3 p-5 pb-3">
                <CardTitle className="flex items-center gap-2 text-sm">
                  <Medal className="h-4 w-4 shrink-0 text-amber-500" /> {groupStage.name}
                </CardTitle>
                <Button asChild size="sm" variant="ghost" className="shrink-0">
                  <Link href={`${base}/table`}>
                    Full table <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </Button>
              </CardHeader>
              <CardContent className="overflow-x-auto p-0">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b bg-muted/40 text-left text-[10px] uppercase tracking-wide text-muted-foreground">
                      <th className="w-7 px-2 py-2">#</th>
                      <th className="px-2 py-2">Team</th>
                      <th className="px-1.5 py-2 text-center">P</th>
                      <th className="px-1.5 py-2 text-center">GD</th>
                      <th className="px-2 py-2 text-center font-bold">Pts</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(standings ?? []).map((row, index) => {
                      const team = teamById.get(row.team_id);
                      return (
                        <tr key={row.id} className="border-b last:border-0">
                          <td className="px-2 py-2 text-muted-foreground">{index + 1}</td>
                          <td className="px-2 py-2">
                            <div className="flex items-center gap-2">
                              <Crest
                                name={team?.name ?? "Team"}
                                logoUrl={team?.logo_url}
                                color={team?.home_kit_color ?? "#94A3B8"}
                                size="sm"
                                className="h-5 w-5 rounded text-[8px]"
                              />
                              <span className="truncate font-medium">
                                {team?.name ?? "Unknown team"}
                              </span>
                            </div>
                          </td>
                          <td className="px-1.5 py-2 text-center tabular-nums">{row.played}</td>
                          <td className="px-1.5 py-2 text-center tabular-nums">
                            {row.goal_difference > 0 ? "+" : ""}
                            {row.goal_difference}
                          </td>
                          <td className="px-2 py-2 text-center font-bold tabular-nums">
                            {row.points}
                          </td>
                        </tr>
                      );
                    })}
                    {(standings ?? []).length === 0 ? (
                      <tr>
                        <td colSpan={5} className="px-3 py-6 text-center text-muted-foreground">
                          The table fills up as results are signed off.
                        </td>
                      </tr>
                    ) : null}
                  </tbody>
                </table>
              </CardContent>
            </Card>
          ) : null}
          <Card className={groupStage ? "competition-facts" : "competition-facts facts-wide"}>
            <CardHeader className="p-5 pb-3">
              <CardTitle className="text-sm">At a glance</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 p-5 pt-0 text-sm">
              {[
                { label: "Teams", value: approvedTeams.length },
                { label: "Fixtures", value: fixtures.length },
                { label: "Played", value: completedCount },
                { label: "Goals scored", value: goals },
                { label: "Live now", value: live.length },
              ].map((row) => (
                <div key={row.label} className="flex items-center justify-between gap-3">
                  <span className="text-muted-foreground">{row.label}</span>
                  <span className="font-display font-semibold tabular-nums">{row.value}</span>
                </div>
              ))}
            </CardContent>
          </Card>

        </div>

        )}
          {open && !beforeKickoff ? (
            <Card
              className="competition-entry border-primary/40 bg-primary-soft/40"
              style={{ borderColor: tenant?.primary_color ?? undefined }}
            >
              <CardContent className="space-y-3 p-5">
                <Badge variant="success">
                  <ShieldCheck className="h-3 w-3" /> Entry open
                </Badge>
                <p className="font-display text-lg font-semibold leading-tight">
                  {tournament.max_teams - approvedTeams.length} slots left
                </p>
                <p className="text-xs text-muted-foreground">
                  {pluralize(tournament.min_squad_size, "player")} minimum squad · entry{" "}
                  {formatMoney(tournament.registration_fee)}.
                </p>
                <Button asChild className="w-full">
                  <Link href={`${base}/register`}>
                    Register a team <ArrowRight className="h-4 w-4" />
                  </Link>
                </Button>
              </CardContent>
            </Card>
          ) : null}

      </div>

      {tournament.rules_md?.trim() ? (
        <div className="container pb-10">
          <Card>
            <CardHeader className="flex-row items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-primary" />
              <CardTitle className="text-sm">Rules &amp; eligibility</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-muted-foreground">
                {tournament.rules_md}
              </p>
            </CardContent>
          </Card>
        </div>
      ) : null}

      {fixtures.length > 0 ? (
        <div className="container pb-10">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-card px-5 py-4">
            <div className="flex min-w-0 items-center gap-2.5 text-xs text-muted-foreground">
              <MatchStatusBadge status={live.length ? "FIRST_HALF" : "SCHEDULED"} />
              <span>
                {live.length
                  ? "Scores update live as the referee records them."
                  : "Every fixture has its own match centre with lineups and the timeline."}
              </span>
            </div>
            <Button asChild size="sm" variant="outline">
              <Link href={`${base}/table`}>
                Standings <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
