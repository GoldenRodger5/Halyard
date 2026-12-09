#!/usr/bin/env bash
#
# Qualify a release candidate on a disposable Postgres. Reusable for any SHA:
# run it from a worktree checked out at the candidate.
#
#   scripts/release/qualify-candidate.sh            # everything
#   QUALIFY_STEPS="migrations vitest" scripts/release/qualify-candidate.sh
#   QUALIFY_STEPS=vitest QUALIFY_VITEST_ARGS="apps/worker/src/x.test.ts" ...   # focused rerun
#
# Steps (all run; each reports its own verdict, the script exits non-zero if any failed):
#   migrations  every migration from scratch with psql ON_ERROR_STOP, plus the release
#               migration checks (momentcircuit_* RLS untouched, marker, outcome check,
#               publication_delete_attempts RLS)
#   types       generated types are current against the from-scratch schema (CI parity)
#   vitest      the full suite, HALYARD_REQUIRE_DB=1, two forks
#   tsc         tsc --noEmit in all 8 workspaces
#   lint        each workspace's own lint script (turbo needs pnpm install; see below)
#   build       apps/web next build; worker has no build script (Docker runs tsx), so
#               its check is a module-graph load of the handler registry
#
# Safety: never touches a hosted database. Postgres runs on a private port with trust auth
# under $QUALIFY_WORK and is stopped and deleted on every exit path. Heavy work runs only
# while this script holds /tmp/heavy-recipefix.lock (mkdir), at nice 10, after the 1-min load
# falls below 20. Per-package node_modules links are created only where absent and removed on
# exit. Logs go to $QUALIFY_WORK/logs-<sha>/; only summaries reach stdout.
set -uo pipefail

ROOT="$(git rev-parse --show-toplevel)"
SHA="$(git -C "$ROOT" rev-parse --short=8 HEAD)"
WORK="${QUALIFY_WORK:-/Volumes/T9/Halyard-media/_tmp/agent4}"
NM_SOURCE="${QUALIFY_NODE_MODULES_FROM:-/Users/isaacmineo/PROJECT_2025/halyard-bypass-20261208}"
PORT="${QUALIFY_PG_PORT:-55438}"
STEPS="${QUALIFY_STEPS:-migrations types vitest tsc lint build}"
LOCK=/tmp/heavy-recipefix.lock
PGDATA="$WORK/pg"
LOGS="$WORK/logs-$SHA"
WORKSPACES="apps/web apps/worker packages/audit packages/core packages/db packages/marketing packages/render packages/ui"

mkdir -p "$WORK" "$LOGS"
export TMPDIR="$WORK"
SUMMARY="$LOGS/summary.txt"
: > "$SUMMARY"
LOCK_OURS=0
LINKS=()
FAILED=0

cleanup() {
  if [ -f "$PGDATA/postmaster.pid" ]; then pg_ctl -D "$PGDATA" -m fast stop >/dev/null 2>&1; fi
  rm -rf "$PGDATA"
  for l in "${LINKS[@]+"${LINKS[@]}"}"; do [ -L "$l" ] && rm "$l"; done
  if [ "$LOCK_OURS" = 1 ]; then rmdir "$LOCK" 2>/dev/null; fi
}
trap cleanup EXIT INT TERM

record() { # step verdict detail
  printf '%-12s %-5s %s\n' "$1" "$2" "$3" | tee -a "$SUMMARY"
  [ "$2" = PASS ] || FAILED=1
}
want() { case " $STEPS " in *" $1 "*) return 0 ;; *) return 1 ;; esac; }
load1() { sysctl -n vm.loadavg 2>/dev/null | awk '{print int($2)}' || uptime | awk -F'load averages?: ' '{print int($2)}'; }

# ── lock and load ─────────────────────────────────────────────────────────────
until mkdir "$LOCK" 2>/dev/null; do echo "waiting for $LOCK"; sleep 30; done
LOCK_OURS=1
while [ "$(load1)" -ge 20 ]; do echo "load $(load1) >= 20, waiting"; sleep 30; done

# ── node_modules links (a linked worktree has only the root link) ────────────
for ws in $WORKSPACES; do
  if [ ! -e "$ROOT/$ws/node_modules" ] && [ -d "$NM_SOURCE/$ws/node_modules" ]; then
    ln -s "$NM_SOURCE/$ws/node_modules" "$ROOT/$ws/node_modules" && LINKS+=("$ROOT/$ws/node_modules")
  fi
done

# ── disposable Postgres ───────────────────────────────────────────────────────
rm -rf "$PGDATA"
initdb -D "$PGDATA" -U postgres --auth=trust >"$LOGS/initdb.log" 2>&1 || { record postgres FAIL "initdb (see initdb.log)"; exit 1; }
pg_ctl -D "$PGDATA" -l "$LOGS/postgres.log" -w \
  -o "-p $PORT -k $WORK -c listen_addresses=127.0.0.1 -c max_connections=300 -c fsync=off" start >/dev/null \
  || { record postgres FAIL "pg_ctl start (see postgres.log)"; exit 1; }
BASE="postgres://postgres@127.0.0.1:$PORT"
for r in anon authenticated; do psql "$BASE/postgres" -qAt -v ON_ERROR_STOP=1 -c "create role $r nologin" >/dev/null; done
psql "$BASE/postgres" -qAt -v ON_ERROR_STOP=1 -c "create role service_role nologin bypassrls" >/dev/null
record postgres PASS "$(postgres --version | awk "{print \$3}") on 127.0.0.1:$PORT, roles anon/authenticated/service_role(bypassrls)"

export TEST_DATABASE_URL="$BASE/postgres"
export HALYARD_REQUIRE_DB=1
N="nice -n 10"
MIGS="$ROOT/supabase/migrations"

apply_range() { # db, lower-exclusive, upper-exclusive (version prefixes; empty = open)
  local db="$1" lo="$2" hi="$3" n=0 f v
  for f in $(ls "$MIGS"/*.sql | sort); do
    v="$(basename "$f")"; v="${v%%_*}"
    if [ -n "$lo" ] && [[ ! "$v" > "$lo" ]]; then continue; fi
    if [ -n "$hi" ] && [[ ! "$v" < "$hi" ]]; then continue; fi
    psql "$BASE/$db" -qAt -v ON_ERROR_STOP=1 -f "$f" >>"$LOGS/migrations.log" 2>&1 || { echo "FAILED $(basename "$f")" >>"$LOGS/migrations.log"; return 1; }
    n=$((n + 1))
  done
  echo "$n"
}

# ── migrations ───────────────────────────────────────────────────────────────
if want migrations; then
  : > "$LOGS/migrations.log"
  psql "$BASE/postgres" -qAt -c "create database qual_fresh" >/dev/null
  total=$(ls "$MIGS"/*.sql | wc -l | tr -d ' ')
  if applied=$(apply_range qual_fresh "" ""); then
    record mig-fresh PASS "$applied/$total migrations applied from scratch in order"
  else
    record mig-fresh FAIL "$(tail -1 "$LOGS/migrations.log")"
  fi

  # Release checks: a database at the production marker, momentcircuit_* tables in their
  # production RLS state (enabled where the migrations enabled it, never forced), plus three
  # synthetic shapes so every combination is covered; then 150000 and 170000.
  psql "$BASE/postgres" -qAt -c "create database qual_release" >/dev/null
  if pre=$(apply_range qual_release "" 20261208150000); then
    psql "$BASE/qual_release" -qAt -v ON_ERROR_STOP=1 >>"$LOGS/migrations.log" 2>&1 <<'SQL'
create table public.momentcircuit_qual_enabled (id int primary key);
alter table public.momentcircuit_qual_enabled enable row level security;
create policy qual_read on public.momentcircuit_qual_enabled for select to authenticated using (true);
create table public.momentcircuit_qual_enabled_nopolicy (id int primary key);
alter table public.momentcircuit_qual_enabled_nopolicy enable row level security;
create table public.momentcircuit_qual_disabled (id int primary key);
do $$ declare t text; begin
  for t in select c.relname from pg_class c join pg_namespace n on n.oid = c.relnamespace
            where n.nspname = 'public' and c.relkind = 'r' and c.relname like 'momentcircuit\_%' loop
    execute format('alter table public.%I no force row level security', t);
  end loop; end $$;
create schema qual;
create table qual.before as
  select c.relname, c.relrowsecurity, c.relforcerowsecurity,
         coalesce((select string_agg(p.policyname || ':' || p.cmd || ':' || p.roles::text || ':' ||
                                     coalesce(p.qual, '') || ':' || coalesce(p.with_check, ''), '|' order by p.policyname)
                     from pg_policies p where p.schemaname = 'public' and p.tablename = c.relname), '') as policies
    from pg_class c join pg_namespace n on n.oid = c.relnamespace
   where n.nspname = 'public' and c.relkind = 'r' and c.relname like 'momentcircuit\_%';
SQL
    seeded=$(psql "$BASE/qual_release" -qAt -c "select count(*) from qual.before")
    post_ok=1
    for v in 20261208150000 20261208170000; do
      psql "$BASE/qual_release" -qAt -v ON_ERROR_STOP=1 -f "$(ls "$MIGS"/${v}_*.sql)" >>"$LOGS/migrations.log" 2>&1 || post_ok=0
    done
    if [ "$post_ok" = 1 ] && psql "$BASE/qual_release" -qAt -v ON_ERROR_STOP=1 >>"$LOGS/migrations.log" 2>&1 <<'SQL'
create table qual.after as
  select c.relname, c.relrowsecurity, c.relforcerowsecurity,
         coalesce((select string_agg(p.policyname || ':' || p.cmd || ':' || p.roles::text || ':' ||
                                     coalesce(p.qual, '') || ':' || coalesce(p.with_check, ''), '|' order by p.policyname)
                     from pg_policies p where p.schemaname = 'public' and p.tablename = c.relname), '') as policies
    from pg_class c join pg_namespace n on n.oid = c.relnamespace
   where n.nspname = 'public' and c.relkind = 'r' and c.relname like 'momentcircuit\_%';
do $$ declare d int; s int; f int; begin
  select count(*) into s from qual.before;
  if s < 4 then raise exception 'seed matched only % momentcircuit tables', s; end if;
  select count(*) into f from qual.before where relrowsecurity;
  if f = 0 then raise exception 'no seeded momentcircuit table has RLS enabled; the check would be vacuous'; end if;
  select count(*) into d from ((select * from qual.before except select * from qual.after)
                               union all (select * from qual.after except select * from qual.before)) x;
  if d <> 0 then raise exception 'momentcircuit_* RLS or policies changed on % rows', d; end if;
  if (select version from public.schema_version) <> '20261208170000' then
    raise exception 'schema_version is %', (select version from public.schema_version); end if;
  if not exists (select 1 from pg_constraint where conname = 'publications_outcome_check'
                    and conrelid = 'public.publications'::regclass) then
    raise exception 'publications_outcome_check missing'; end if;
  if not exists (select 1 from pg_class where oid = 'public.publication_delete_attempts'::regclass
                    and relrowsecurity and relforcerowsecurity) then
    raise exception 'publication_delete_attempts RLS not enabled and forced'; end if;
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'publication_delete_attempts') then
    raise exception 'publication_delete_attempts has no policy'; end if;
  if exists (select 1 from information_schema.table_privileges where table_schema = 'public'
                and table_name = 'publication_delete_attempts' and grantee in ('anon', 'authenticated')) then
    raise exception 'publication_delete_attempts is granted to anon or authenticated'; end if;
end $$;
SQL
    then
      enabled=$(psql "$BASE/qual_release" -qAt -c "select count(*) filter (where relrowsecurity) from qual.before")
      record mig-release PASS "$pre pre-release migrations, then 150000+170000; $seeded momentcircuit_* tables ($enabled RLS-enabled, 0 forced) unchanged; marker 20261208170000; outcome check present; publication_delete_attempts RLS enabled+forced, policy present, no anon/authenticated grant"
    else
      record mig-release FAIL "$(grep -m1 -i 'error' "$LOGS/migrations.log" | cut -c1-200)"
    fi
  else
    record mig-release FAIL "pre-release migrations failed: $(tail -1 "$LOGS/migrations.log")"
  fi
fi

# ── generated types (CI parity) ──────────────────────────────────────────────
if want types; then
  if (cd "$ROOT" && DATABASE_URL="$BASE/qual_fresh" $N npx tsx scripts/gen-types.ts) >"$LOGS/types.log" 2>&1; then
    if git -C "$ROOT" diff --quiet -- packages/db/src/types.gen.ts; then
      record types PASS "types.gen.ts identical to the from-scratch schema"
    else
      git -C "$ROOT" diff -- packages/db/src/types.gen.ts >"$LOGS/types.diff"
      git -C "$ROOT" checkout -- packages/db/src/types.gen.ts
      record types FAIL "types.gen.ts is stale (diff in types.diff; file restored)"
    fi
  else
    record types FAIL "gen-types errored (see types.log)"
  fi
fi

# ── vitest ───────────────────────────────────────────────────────────────────
if want vitest; then
  (cd "$ROOT" && $N npx vitest run --pool=forks --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2 ${QUALIFY_VITEST_ARGS:-} \
      --reporter=default --reporter=json --outputFile.json="$LOGS/vitest.json") >"$LOGS/vitest.log" 2>&1
  rc=$?
  counts=$(node -e '
    const r = require(process.argv[1]);
    const failed = r.testResults.flatMap(f => f.assertionResults.filter(a => a.status === "failed").map(a => f.name.replace(process.argv[2] + "/", "") + " :: " + a.fullName));
    const badFiles = r.testResults.filter(f => f.status === "failed" && f.assertionResults.every(a => a.status !== "failed")).map(f => f.name.replace(process.argv[2] + "/", "") + " :: " + (f.message || "").split("\n")[0].slice(0, 160));
    console.log(`${r.numTotalTestSuites} suites, ${r.testResults.length} files, ${r.numTotalTests} tests: ${r.numPassedTests} pass, ${r.numFailedTests} fail, ${r.numPendingTests + (r.numTodoTests||0)} skipped/todo`);
    for (const f of [...failed, ...badFiles]) console.log("  FAIL " + f);
  ' "$LOGS/vitest.json" "$ROOT" 2>/dev/null || tail -5 "$LOGS/vitest.log")
  record vitest "$([ $rc = 0 ] && echo PASS || echo FAIL)" "$(echo "$counts" | head -1)"
  echo "$counts" | tail -n +2 | tee -a "$SUMMARY"
fi

# ── typecheck ────────────────────────────────────────────────────────────────
if want tsc; then
  for ws in $WORKSPACES; do
    log="$LOGS/tsc-$(echo "$ws" | tr / -).log"
    if (cd "$ROOT/$ws" && $N npx tsc --noEmit) >"$log" 2>&1; then record "tsc" PASS "$ws"
    else record "tsc" FAIL "$ws: $(grep -c 'error TS' "$log") errors, first: $(grep -m1 'error TS' "$log" | cut -c1-160)"; fi
  done
fi

# ── lint ─────────────────────────────────────────────────────────────────────
if want lint; then
  # turbo runs pnpm install first, which a linked worktree refuses; run each workspace's own script.
  for ws in $WORKSPACES; do
      log="$LOGS/lint-$(echo "$ws" | tr / -).log"
      cmd=$(node -e "console.log(require('$ROOT/$ws/package.json').scripts?.lint || '')")
      [ -z "$cmd" ] && { record lint PASS "$ws (no lint script)"; continue; }
      if (cd "$ROOT/$ws" && $N npx --no-install $cmd) >"$log" 2>&1; then record lint PASS "$ws: $cmd"
      else record lint FAIL "$ws: $(grep -Em1 'error|✖' "$log" | cut -c1-160)"; fi
    done
fi

# ── builds ───────────────────────────────────────────────────────────────────
if want build; then
  if (cd "$ROOT/apps/web" && $N npm run build --silent) >"$LOGS/build-web.log" 2>&1; then
    record build-web PASS "apps/web next build ($(grep -cE '^[├└┌] ' "$LOGS/build-web.log") routes listed)"
  else
    record build-web FAIL "$(grep -Em1 'Error|error' "$LOGS/build-web.log" | cut -c1-200)"
  fi
  if (cd "$ROOT/apps/worker" && $N npx tsx -e "import('./src/handlers/index.ts').then(m => { const n = Object.keys(m.HANDLERS ?? {}).length; if (!n) { console.error('no handlers'); process.exit(1); } console.log(n + ' handlers'); process.exit(0); }).catch(e => { console.error(e); process.exit(1); })") >"$LOGS/build-worker.log" 2>&1; then
    record build-worker PASS "no build script (Docker runs tsx); handler registry loads: $(tail -1 "$LOGS/build-worker.log")"
  else
    record build-worker FAIL "$(grep -m1 -i error "$LOGS/build-worker.log" | cut -c1-200)"
  fi
fi

echo "candidate $SHA ($( [ -z "$(git -C "$ROOT" status --porcelain)" ] && echo clean tree || echo DIRTY tree))  logs $LOGS" | tee -a "$SUMMARY"
exit $FAILED
