// A public repository on GitHub (`github:owner/name`): what anyone can read about it without signing in. Plain data,
// JSON-safe. `githubRepoFromApi` maps GitHub's REST answer (GET /repos/OWNER/NAME, optionally the latest tag) to it, so
// a page or app that fetches it itself passes the result straight on. The `github` kind of the ref system draws it.
import type { DragRef } from "../../lib/drag-ref";

export type GithubRepoData = {
  /** owner/name, e.g. "hull-os/hull". */
  id: string;
  /** Its name alone ("hull"). */
  name: string;
  owner: string;
  description?: string;
  /** SPDX id of its licence ("MIT"), when GitHub recognises one. */
  license?: string;
  /** Its newest tag ("hull-0.1.0"). */
  tag?: string;
  /** ISO time of its last push. */
  pushed?: string;
  stars?: number;
  /** The default branch ("main"). */
  branch?: string;
  archived?: boolean;
};

/** owner/name as GitHub allows them: an owner of letters, digits and hyphens; a name that isn't "." or "..". */
export const GITHUB_ID = /^[A-Za-z0-9][A-Za-z0-9-]*\/(?!\.\.?$)[\w.-]+$/;

/** Its page on GitHub. */
export function githubUrl(id: string, path = ""): string {
  return `https://github.com/${id}${path}`;
}

/** The repo's licence file on its default branch (GitHub shows the licence there). */
export function githubLicenseUrl(r: Pick<GithubRepoData, "id" | "branch">): string {
  return githubUrl(r.id, `/blob/${r.branch ?? "main"}/LICENSE`);
}

/** "pushed today", "pushed 3 days ago"… (null without a push time). */
export function githubPushedText(r: Pick<GithubRepoData, "pushed">, now = Date.now()): string | null {
  if (!r.pushed) return null;
  const days = Math.floor((now - new Date(r.pushed).getTime()) / 86_400_000);
  const ago = days <= 0 ? "today" : days === 1 ? "yesterday" : days < 60 ? `${days} days ago` : `${Math.round(days / 30)} months ago`;
  return `pushed ${ago}`;
}

type ApiRepo = {
  full_name?: string;
  name?: string;
  owner?: { login?: string };
  description?: string | null;
  license?: { spdx_id?: string | null } | null;
  pushed_at?: string | null;
  stargazers_count?: number;
  default_branch?: string;
  archived?: boolean;
};

/** GitHub's `GET /repos/OWNER/NAME` answer (and, if fetched, `GET /repos/OWNER/NAME/tags`) as GithubRepoData. */
export function githubRepoFromApi(api: ApiRepo, tags?: { name?: string }[] | null): GithubRepoData | null {
  const id = api.full_name;
  if (!id || !GITHUB_ID.test(id)) return null;
  const [owner, name] = id.split("/");
  const spdx = api.license?.spdx_id;
  return {
    id,
    name: api.name ?? name,
    owner: api.owner?.login ?? owner,
    ...(api.description ? { description: api.description } : {}),
    ...(spdx && spdx !== "NOASSERTION" ? { license: spdx } : {}),
    ...(tags?.[0]?.name ? { tag: tags[0].name } : {}),
    ...(api.pushed_at ? { pushed: api.pushed_at } : {}),
    ...(typeof api.stargazers_count === "number" ? { stars: api.stargazers_count } : {}),
    ...(api.default_branch ? { branch: api.default_branch } : {}),
    ...(api.archived ? { archived: true } : {}),
  };
}

/** A repo as a drag ref (`github:owner/name "title"`). */
export function githubRef(r: GithubRepoData | string, title?: string): DragRef {
  return typeof r === "string" ? { kind: "github", id: r, ...(title ? { title } : {}) } : { kind: "github", id: r.id, title: title ?? r.id, data: r };
}
