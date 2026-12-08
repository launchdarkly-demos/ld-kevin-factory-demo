# Facilitator runbook

Operational detail for running the session and the practice slots. The demo
mechanics are in [../demo-runbook.md](../demo-runbook.md); this file is about
not getting caught out in front of a room.

## The day before

- [ ] Operate > **Reset** on the deck (laptop alternative: `git checkout
      develop && git pull`, then `scripts/reset-demo.sh --yes`). Confirm the
      deck comes up at TAXI with an empty tape.
- [ ] Dry-run act 1 end to end. Note the classifier time; it varies.
- [ ] Confirm the policy still reads 10% / 1 min, 25% / 1 min, 50% / 2 min
      with both metrics attached and auto-rollback on.
- [ ] Confirm the Operate menu shows in the header. If not, the deck is
      missing one of `GITHUB_TOKEN`, `GITHUB_REPO`, `LD_API_KEY`,
      `LD_PROJECT_KEY` (`.env` on a laptop, secrets in Demo Depot). Confirm the
      Production SDK key is set (header reads "live").
- [ ] Reset again so the room sees a clean start, or deliberately pre-merge
      act 1 (see below).

## One hour before

- [ ] Project settings > Automations: the project's **Auto-flag** and
      **Auto-release** switches are on, and so are the repository's own
      switches under each. Settings are per project now; there is no
      account-wide switch for someone else to turn off.
- [ ] Project settings > Release settings: Production has a default
      environment release plan and the project has a default flag release
      plan. Auto-release does not start without both.
- [ ] The repository is private, and your GitHub identity is authorized
      (Automations > Authorize GitHub).
- [ ] Browser tabs, in order: the deck (full screen on the shared display),
      the repo's pull requests page, the flag list in LaunchDarkly, the
      environment release plan.
- [ ] No terminal needed: every step is in the Operate menu. If you prefer
      the scripts, a terminal in the repo on `main`, font large enough to
      read from the back.
- [ ] Decide: act 1 live or pre-merged. Pre-merged is the default for a
      60-minute session.
- [ ] If pre-merging: Operate > PR 1, Approve, Merge, then wait for
      baseline, let it reach CRUISE. Leave the PR conversation open in a tab; you will
      walk through it instead of waiting for it.
- [ ] Optional: start `scripts/capture.sh 10` in a second terminal to record.

## Known failure modes and the fix

| Symptom | Cause | Fix | Time |
|---|---|---|---|
| App never reacts to the PR (no 👀 in 2 minutes) | Repo switches off, repo public, PR is a draft, or app install changed | Project settings > Automations: check Auto-flag and Auto-release are on for the project and the repo; `@launchdarkly plan` for a draft | 1 min |
| App reacts (👀 then 🚀) but never posts a plan | Auto-flag is switched off for the project (Project settings > Automations; before November 2026 this was an account-wide switch). The switch is shared across the whole account; someone else can turn it off | Turn account-wide auto-flagging back on, then `@launchdarkly plan` on the PR. Check this switch in the hour-before list | 1 min |
| "LaunchDarkly suggests no changes" | Classifier found nothing to protect | Reply `@launchdarkly refine gate this behind a boolean flag per CLAUDE.md`; plan arrives in ~90 s. Say "judgment, not a regex" | 2 min |
| App asks a question instead of planning | It could not find a default release plan | Check Project settings > Release settings has both defaults, then `@launchdarkly replan` | 2 min |
| Tape stays empty 30 s after merge | Deck has not self-deployed yet, or cannot (banner says why: not on `main`, or local changes) | Wait for "restarting on the new code" in the flight log, or Operate > Redeploy (`scripts/deploy.sh`) | 30 s |
| Deployed, but no release after three minutes | No default flag release plan or environment release plan, or Auto-release off for the repo | Operate > Turn on, serve baseline, then fix the settings before the next run | 1 min |
| Tape jumps to 100% immediately | Someone switched the flag on by hand with the default rule serving the new behaviour | Leave the flag alone during the demo; the release turns it on itself | 1 min |
| Open PR 2 fails with a conflict | The App gated something on PR 1 next to a line PR 2 edits | Reset and rerun; report it so the PR 2 patch can be moved | 5 min |
| "Plan applied" mentions a duplicate flag in another project | App created a stray flag in the account's `default` project | Ignore during the demo; archive it afterwards | 0 |
| Deck unresponsive or port in use | Wedged process | `scripts/deploy.sh --no-pull`; in Demo Depot, restart the instance | 10 s |
| Operate action fails with "patch … does not apply onto main" | `main` still carries the previous run | Operate > Reset, then retry | 1 min |
| Approve posted from the menu, App does nothing | The deck's GitHub token belongs to a user LaunchDarkly does not know | Comment `@launchdarkly approve` from your own GitHub account; fix the token later | 1 min |
| Reset refuses with "commits on origin/main" | Someone committed to `main` directly | Those commits belong on `develop`; cherry-pick them there, move the tag, re-run. Or `--yes --discard-main` if they are disposable | 2 min |

## Narration under failure

The audience does not know the script. Every row above has a one-line cover:

- Refine: "It didn't think this needed a flag. For the demo I want one, so I'll ask."
- Deploy: "That's my deploy step; the release waits until the new code is actually running."
- Release button: "I'll start the release by hand; it pre-fills everything from the policy, which is the point."

## Reset between groups

Operate > **Reset** (confirm the dialog). From a laptop:

```bash
scripts/reset-demo.sh          # review the plan
scripts/reset-demo.sh --yes    # apply: closes PRs, deletes branches and flags, resets main, restarts the deck
```

About 30 seconds. Then archive any stray flag in the `default` project.

## Practice slot (30 minutes per SE)

1. SE resets and starts narrating from the opening. Facilitator says nothing.
2. During act 1 the facilitator induces one stall from the table above
   (skip the deploy, or leave Treatment as the default). The SE must notice
   from the deck, name it, and recover using the runbook.
3. Act 2 to DISENGAGED.
4. Facilitator draws three objections from value-drivers.md. SE answers in
   under a minute each.

## Certification checklist

- [ ] Opening delivered in under two minutes without notes.
- [ ] Both acts completed; narration stayed behind the deck, not ahead of it.
- [ ] Recovered from the induced stall within the listed time.
- [ ] Said at least one "what it is not" line unprompted.
- [ ] Three objections answered; none included pricing or dates.
- [ ] Reset the environment for the next person.

## Timings to quote (observed, 8 December 2026)

| Beat | Typical |
|---|---|
| PR open to app reaction | under 30 s |
| PR open to plan | about 2 min |
| Approve to "Plan applied" with commit | about 1.5 min |
| Deploy to release start (no action needed) | 1.5 to 2 min |
| Act 1 rollout to CRUISE | about 4.5 min |
| Act 2 start to rollback | about 2 min, in the 25% stage |
