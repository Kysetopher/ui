import { test } from "node:test";
import assert from "node:assert/strict";
import { githubLicenseUrl, githubPushedText, githubRef, githubRepoFromApi } from "./github-data.ts";

const API = { full_name: "hull-os/hull", name: "hull", owner: { login: "hull-os" }, description: "Hull", license: { spdx_id: "MIT" },
  pushed_at: "2026-12-31T16:16:31Z", stargazers_count: 3, default_branch: "main" };

test("GitHub's answer maps to the repo's data, with its newest tag", () => {
  assert.deepEqual(githubRepoFromApi(API, [{ name: "hull-0.1.0" }]), {
    id: "hull-os/hull", name: "hull", owner: "hull-os", description: "Hull", license: "MIT", tag: "hull-0.1.0",
    pushed: "2026-12-31T16:16:31Z", stars: 3, branch: "main",
  });
});

test("an unknown licence, a missing name or an odd id give no guess", () => {
  assert.equal(githubRepoFromApi({ ...API, license: { spdx_id: "NOASSERTION" } })?.license, undefined);
  assert.equal(githubRepoFromApi({}), null);
  assert.equal(githubRepoFromApi({ full_name: "../etc" }), null);
  assert.equal(githubRepoFromApi({ full_name: "hull-os/.." }), null);
});

test("links, push time and the ref", () => {
  assert.equal(githubLicenseUrl({ id: "hull-os/hull", branch: "main" }), "https://github.com/hull-os/hull/blob/main/LICENSE");
  assert.equal(githubPushedText({ pushed: "2026-12-31T00:00:00Z" }, Date.parse("2027-01-03T00:00:00Z")), "pushed 3 days ago");
  assert.deepEqual(githubRef("hull-os/hull", "Code"), { kind: "github", id: "hull-os/hull", title: "Code" });
});
