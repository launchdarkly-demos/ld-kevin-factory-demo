# Flight Deck demo runbook

Two pull requests, one guarded release that lands, one that rolls back.
About 15 minutes live if PR 1 is merged before the audience arrives.

## Branches

`main` is disposable: `scripts/reset-demo.sh` rewrites it to the
`demo-baseline` tag before every run. Make your own changes on `develop`, then
move the tag so the next reset carries them:

```bash
git checkout develop && git pull
# ...commit...
git push origin develop
git tag -f demo-baseline && git push -f origin refs/tags/demo-baseline:refs/tags/demo-baseline
scripts/update-demo-branches.sh   # rebuild demo/pr1 and demo/pr2, which launch copies cherry-pick
```

The reset refuses to run if `main` holds commits it does not recognise.

## Driving it from the page

Every step below that names a script or a LaunchDarkly click has a button in
the deck's **Operate** menu (top right): open PR 1 or 2, Approve, Refine,
Merge, Redeploy, Reset, and Turn on serving baseline as a fallback. The menu shows when the
deck has `GITHUB_TOKEN`, `GITHUB_REPO`, `LD_API_KEY` and `LD_PROJECT_KEY`,
which the Demo Depot container does; on a laptop add them to `.env`. The
GitHub token's owner must be a GitHub user connected to LaunchDarkly
(Project settings > Automations > Authorize GitHub), because every command
except `help` is refused from anyone else. The pull request's author owns it;
someone else takes it over with `@launchdarkly claim`. Outcomes land in the flight
log, so the room sees "opened PR #22" next to the passengers.

## Before the session

0. Check the project is ready for autopilot (Project settings > Automations
   and Release settings; `scripts/provision-launch.sh` and a Depot launch set
   all of this up for their own project):
   - the repository is **private** (Release Autopilot does not run in public
     repositories) and its Auto-flag and Auto-release switches are on;
   - Production has a **default environment release plan** (the guarded
     10 / 25 / 50% plan with both metrics);
   - the project has a **default flag release plan** that lists Production
     with the trigger `flag_eval`. Without both defaults auto-release never
     starts.
1. Reset everything: Operate > **Reset**, or `scripts/reset-demo.sh --yes`. Closes open PRs, deletes
   feature branches, forces `main` back to the `demo-baseline` tag, deletes
   the project's flags, restarts the deck. Dry run without `--yes`.
2. Open http://localhost:7777 on the big screen. It should read **TAXI** with
   an empty altitude tape.
3. Optional head start: run act 1 through the merge now, so the audience sees
   it already at CRUISE and act 2 gets the live time.
4. To record the run for the README animation, start
   `scripts/capture.sh 10` in a second terminal before act 1 and stop it with
   Ctrl-C after the rollback. Then `node scripts/make-gif.mjs` writes
   `docs/media/flight-deck.png` (use `--every=2` or `--delay=300` to tune
   length and pace). Frames are git-ignored; commit the animation.

## Act 1: express boarding lane (lands)

1. Operate > **PR 1 express lane** (or `scripts/open-pr.sh 1`). Opens the PR from the stored patch.
2. Within a minute the GitHub App reacts with eyes. About four minutes later it
   posts a proposal with a confidence and a risk level: one boolean flag, plus
   a release that follows the project's default flag release plan. Talking
   points while waiting: the deck, the release plan, the metrics it watches.
3. Operate > **Approve** on the PR row (posts `@launchdarkly approve`, which
   approves the flag and the release together; `approve flag` and
   `approve release` do them one at a time). About two minutes later: "Plan
   applied", a commit from the App wrapping the lane behind the flag, flag
   created off in LaunchDarkly.
4. Operate > **Merge**. Within about 30 seconds the deck notices `main` moved, pulls,
   and restarts itself; the flight log shows "main moved to …: deploying" and
   then "restarting on the new code". That is the deploy. If you do not want
   to wait, Operate > **Redeploy** (or `scripts/deploy.sh`) does the same thing now. The deck only
   self-deploys from a clean `main` checkout; otherwise it shows the orange
   banner and leaves it to you.
5. **Nothing to do: the release starts by itself.** The flag release plan's
   trigger is `flag_eval`: once the pull request is merged, the release
   begins as soon as the deployed code evaluates the flag in Production, and
   the deck evaluates it for every passenger. The Release tab shows phase 1
   in progress and the deck's lamp reads **CLIMB**.
   This step has not been rehearsed since the product changed in November
   2026. Before then the release only started when someone turned the flag on
   serving the baseline, and Operate > **Turn on, serve baseline** on the flag
   row still does that in one semantic patch; use it if the release has not
   started two minutes after the deploy. `@launchdarkly approve release` on
   the pull request is the other documented way to start it.
6. Watch: 10% at once, 25% at +1 min, 50% at +2, 100% and **CRUISE** at
   about +4. New-path boarding time about 4 simulated minutes against 5.5.
   Passengers turn gold as they clear security, so the new path is visible for
   the whole walk to the gate.

## Act 2: gate upgrade offers (rolls back)

1. Operate > **PR 2 upgrade offers** (or `scripts/open-pr.sh 2`). The classifier flags this one unaided and warns
   that the boarding-time guard may roll it back.
2. Approve, wait for "Plan applied", Merge, wait for the self-deploy (or
   Redeploy).
3. Watch: release starts once the deployed code evaluates the flag, 10% then 25%. Plus and Elite
   passengers pause at the door with a purple ring; the new-path boarding time
   gauge climbs past baseline and turns red. At roughly +3 minutes the guard
   rolls back: the tape falls to 0% and the lamp reads **DISENGAGED**. The
   flight log records each step and the rollback.

## If something stalls

- No eyes reaction within two minutes: open Project settings > Automations
  and check the Auto-flag switch and the repository's own switch are on, and
  that the repository is private. A draft pull request is skipped until
  someone posts `@launchdarkly plan`.
- Release never starts: the project has no default flag release plan, or
  Production has no default environment release plan (Project settings >
  Release settings), or Auto-release is off for the repository.
- Classifier says "no flag needed": Operate > **Refine** (posts
  `@launchdarkly refine`), or reply by hand with `@launchdarkly refine gate
  this behind a boolean flag per CLAUDE.md`.
- Release tab stuck at "Not ready": the deck has not evaluated the flag yet
  (wait for the self-deploy), or use Operate > Turn on, serve baseline.
- Deck shows "offline": `LD_SDK_KEY` missing from `.env`.
- Altitude tape stays empty after merge: wait 30 seconds for the self-deploy,
  or Operate > Redeploy (`scripts/deploy.sh`). An orange banner that stays up means the deck
  cannot self-deploy (not on `main`, or local changes); the banner says which.
- Deck unresponsive or port in use: `scripts/deploy.sh --no-pull` kills and
  restarts it. In Demo Depot, restart the instance.
- Operate menu missing from the header: one of `GITHUB_TOKEN`, `GITHUB_REPO`,
  `LD_API_KEY`, `LD_PROJECT_KEY` is unset; `/api/state` lists which under
  `ops.missing`.
- Approve posted but the App ignores it: the GitHub token's owner is not a
  LaunchDarkly-connected GitHub user, or is not the pull request's owner.
  Authorize GitHub in Project settings > Automations, or post
  `@launchdarkly claim` and then approve from your own account.

## Pace

The environment release plan runs 10% / 1 min, 25% / 1 min, 50% / 2 min. The guard has
rolled back about 40 seconds into the 25% stage in every run so far, so the
two-minute last step keeps a safety margin before the change lands at 100%,
after which monitoring stops. The deck runs 8 passengers a second
(`SIM_RATE`) so each stage has enough samples.

## Timing summary

| Beat | Minutes |
|---|---|
| PR open to plan | ~4 |
| Approve to "Plan applied" | ~2 |
| Deploy to release start | ~1 (not re-timed) |
| Act 1 rollout to cruise | ~4 |
| Act 2 rollout to rollback | ~2 |
