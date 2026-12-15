// Entry program for the 2026-12-14 Boost X round on make.fun.
//
// What actually competes here is not code: it is four public posts on X,
// written from one account, each quoting a different recent post by
// @makefunai. This file is the small courier the grader runs twice. It
// picks up POSTS.json from the repository, sanity-checks the list, and
// lays a tidy copy in the output folder. The house scores the posts
// themselves (likes, reposts, quotes read from X), never this output,
// so the program stays deliberately boring: no network, no clock, no
// randomness, and the same bytes out on every run.
//
// Run it the way the grader does:
//   mkdir -p out && MAKEFUN_BOT_DIR=. MAKEFUN_OUTPUT_DIR=out node main.ts
//
// Until the four quote posts are live, POSTS.json carries a placeholder
// address and this program refuses it on purpose: a green local run is
// the signal that real post addresses have been filled in.

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const sourceDir = process.env.MAKEFUN_BOT_DIR ?? "/bot";
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

function bail(reason: string): never {
  console.error(`boost-x courier: ${reason}`);
  process.exit(1);
}

// A post address is https://x.com/<handle>/status/<id>. The house also
// accepts twitter.com and the www./mobile. prefixes, so mirror that here
// instead of rejecting an address the house would happily read.
const ADDRESS =
  /^https:\/\/(?:www\.|mobile\.)?(?:x\.com|twitter\.com)\/([A-Za-z0-9_]+)\/status\/(\d+)\/?$/;

let listed: unknown;
try {
  const raw = readFileSync(join(sourceDir, "POSTS.json"), "utf8");
  listed = (JSON.parse(raw) as { posts?: unknown }).posts;
} catch (err) {
  bail(`POSTS.json unreadable in ${sourceDir}: ${(err as Error).message}`);
}

if (!Array.isArray(listed) || listed.length === 0 || listed.length > 4) {
  bail("POSTS.json must name between one and four posts");
}

const idsSeen = new Set<string>();
let onlyHandle: string | null = null;
for (const item of listed as unknown[]) {
  if (typeof item !== "string") bail("every entry in POSTS.json must be a string");
  const found = ADDRESS.exec(item);
  if (!found) bail(`this is not an X post address: ${item}`);
  const handle = found[1].toLowerCase();
  // Naming one of make.fun's own posts instead of ours is the classic
  // copy-paste slip in this bounty; catch it here rather than at submit.
  if (handle === "makefunai") bail(`that is make.fun's post, not ours: ${item}`);
  if (onlyHandle === null) onlyHandle = handle;
  if (handle !== onlyHandle) bail("all four posts must come from a single account");
  if (idsSeen.has(found[2])) bail(`the same post is listed twice: ${item}`);
  idsSeen.add(found[2]);
}

// Re-emit in one fixed shape. Whatever spacing the hand-edited file had,
// the copy in the output folder is always this exact layout, which is
// what keeps the grader's two runs byte-identical.
const tidy =
  JSON.stringify({ posts: listed as string[] }, null, 2) + "\n";
mkdirSync(outputDir, { recursive: true });
writeFileSync(join(outputDir, "POSTS.json"), tidy, "utf8");
