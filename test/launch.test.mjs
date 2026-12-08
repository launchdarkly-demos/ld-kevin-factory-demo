import { test } from "node:test";
import assert from "node:assert/strict";

import { launchConfig, launchId, repoName, environmentReleasePlan, flagReleasePlan, ENV_PLAN_KEY, METRICS } from "../lib/launch.mjs";

test("a launch is provisioned only when the depot id, both tokens and the project are present", () => {
  const off = launchConfig({});
  assert.equal(off.enabled, false);
  assert.deepEqual(off.missing, ["DD_INSTANCE_ID", "GITHUB_TOKEN", "LD_API_TOKEN or LD_API_KEY", "LD_PROJECT_KEY"]);
  const on = launchConfig({ DD_INSTANCE_ID: "01JD3K7X", GITHUB_TOKEN: "t", LD_API_KEY: "k", LD_PROJECT_KEY: "dd-abc" });
  assert.equal(on.enabled, true);
  assert.equal(on.ldApiKey, "k");
  // The depot's project-writer token is preferred; the account key stays as the fallback.
  const both = launchConfig({ DD_INSTANCE_ID: "x", GITHUB_TOKEN: "t", LD_API_TOKEN: "proj", LD_API_KEY: "acct", LD_PROJECT_KEY: "p" });
  assert.equal(both.ldApiKey, "proj");
  assert.equal(both.ldAccountKey, "acct");
  assert.equal(launchConfig({ DD_INSTANCE_ID: "x", GITHUB_TOKEN: "t", LD_API_TOKEN: "proj", LD_PROJECT_KEY: "p" }).enabled, true);
  assert.equal(on.repo, "launchdarkly-demos/ld-flight-deck-01jd3k7x");
  assert.equal(on.envKey, "production");
});

test("the launch id becomes a safe repo name, and FLIGHT_DECK_LAUNCH_ID overrides the depot id", () => {
  assert.equal(launchId({ DD_INSTANCE_ID: "Inst_42/x" }), "inst-42-x");
  assert.equal(launchId({ DD_INSTANCE_ID: "a", FLIGHT_DECK_LAUNCH_ID: "local-test" }), "local-test");
  assert.equal(repoName("02"), "ld-flight-deck-02");
  const tmpl = launchConfig({ FLIGHT_DECK_TEMPLATE_REPO: "acme/deck-template", DD_INSTANCE_ID: "x" });
  assert.equal(tmpl.repo, "acme/ld-flight-deck-x");
});

test("the environment release plan mirrors the demo runbook: guarded, 10%/1m, 25%/1m, 50%/2m, auto-rollback on both metrics", () => {
  const p = environmentReleasePlan();
  assert.equal(p.key, ENV_PLAN_KEY);
  assert.equal(p.releaseMethod, "progressive_release");
  const r = p.progressiveRelease;
  assert.equal(r.randomizationUnit, "user");
  assert.equal(r.advancementMode, "automatic");
  assert.deepEqual(Object.keys(r.metrics), METRICS.map((m) => m.key));
  assert.ok(Object.values(r.metrics).every((m) => m.autoRollback === true && m.isGroup === false));
  assert.equal(r.phases.length, 1);
  // The API rejects a phase without the randomization-unit clause.
  assert.deepEqual(r.phases[0].clauses, [{ contextKind: "user", attribute: "kind", op: "in", values: ["user"], negate: false }]);
  assert.deepEqual(
    r.phases[0].steps.map((s) => [s.allocation, s.durationMillis]),
    [[10000, 60000], [25000, 60000], [50000, 120000]],
  );
});

test("the flag release plan is the project default and releases to one environment when the merged code evaluates the flag", () => {
  const p = flagReleasePlan("production");
  assert.equal(p.default, true);
  assert.deepEqual(p.environments, [{ environmentKey: "production", environmentReleasePlanKey: ENV_PLAN_KEY, triggerType: "flag_eval" }]);
});
