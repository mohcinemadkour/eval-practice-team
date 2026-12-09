// Starting backlog. Creates the tickets through the board CLI as nova, so they follow the same rules as everything else.
// Usage: node seed/backlog.mjs            (github backend; needs gh auth)
//        BOARD_BACKEND=local node seed/backlog.mjs   (dry run)
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const T = (p, ac, size = 'S', story = '', oos = '-', source = 'Seed backlog (specs/06-product-spec.md)') =>
  `## Problem\n${p}\n\n## User story\n${story || 'As the practice owner, I want this so the practice can find, win and serve evaluation work.'}\n\n## Acceptance criteria\n${ac.map(a => `- [ ] ${a}`).join('\n')}\n\n## Out of scope\n${oos}\n\n## Source\n${source}\n\n## Size\n${size}\n`;

export const SEED = [
  // ---- build track (Forge)
  { title: 'evalkit: scaffold the Python package and a JSONL trace loader', type: 'feature', track: 'build', priority: 'P1', body: T(
    'The practice needs an open-source toolkit as public proof of evaluation skill. It starts with loading traces.',
    ['`toolkit/pyproject.toml` defines package `evalkit` (Python ≥3.10) with a `dev` extra containing pytest and ruff; `npm run test:toolkit` runs ruff + pytest on `toolkit/`',
     '`evalkit.traces.load_jsonl(path)` returns a list of `Trace(id, input, output, metadata)`; blank lines are skipped; malformed JSON raises `ValueError` naming the line number',
     'Missing `id` gets a stable generated id (`line-<n>`); unit tests cover the happy path, blank lines, bad JSON and missing ids',
     '`toolkit/README.md` shows install and a 5-line usage example'], 'S', '', 'No CLI yet; no network access.') },
  { title: 'evalkit: stratified sampler for error review', type: 'feature', track: 'build', priority: 'P2', body: T(
    'Error analysis starts by reading a representative sample of traces, not the first N.',
    ['`evalkit.sample.stratified(traces, n, by, seed)` returns n traces, allocating proportionally per stratum with at least 1 per non-empty stratum',
     'The same seed gives the same sample; different seeds give different samples (tested)',
     '`by` accepts a metadata key or a callable; unknown keys go to stratum `"unknown"`',
     'Tests cover n larger than the population, one stratum, and many small strata']) },
  { title: 'evalkit: failure-mode report in Markdown', type: 'feature', track: 'build', priority: 'P2', body: T(
    'Clients need a readable summary of how their system fails.',
    ['`evalkit.report.failure_modes(annotations)` takes rows of `(trace_id, failure_mode, note)` from CSV or JSONL and returns Markdown',
     'The report has a table of failure modes with count and share (%), sorted by count, plus up to 2 example notes per mode',
     'An empty input produces a clear "no annotations" report; tests compare against a golden file']) },
  { title: 'evalkit: LLM-as-judge agreement metrics', type: 'feature', track: 'build', priority: 'P3', body: T(
    'An automated judge is only trustworthy if it agrees with human labels; clients ask "how good is your judge?".',
    ['`evalkit.agreement.compare(human, judge)` returns accuracy, Cohen\'s kappa and a confusion matrix for categorical labels',
     'Kappa matches a hand-computed textbook example to 3 decimals (tested); mismatched ids raise a clear error',
     'No third-party stats dependency (pure Python)']) },
  { title: 'scripts/metrics.mjs: team KPIs from the board', type: 'feature', track: 'build', priority: 'P2', body: T(
    'The weekly review needs the KPIs from specs/00-vision-and-goals.md §4 without manual counting.',
    ['`node scripts/metrics.mjs` prints lead time (created → released, median days), first-pass approval rate, autonomy rate and the counts per status and pipeline stage',
     'It works with both board backends (uses `board.mjs list --json` plus closed issues where available)',
     'Unit tests with a fixture board in `scripts/test/` run under `npm run test:board`']) },
  // ---- market track (Scout)
  { title: 'Market map v1: who needs AI evaluation, and where they are', type: 'research', track: 'market', priority: 'P1', body: T(
    'The owner needs to know which teams most need AI-system evaluation and how to reach them.',
    ['`practice/market-map.md` describes at least 5 segments (e.g. RAG products, agent startups, regulated industries) with the pain, buying signals and where they gather',
     'Every claim has a source link and an access date; unverified points are marked as such',
     'It ends with the top 3 segments to focus on, each with a reason and one concrete first move'], 'M') },
  { title: 'Competitors and rates v1', type: 'research', track: 'market', priority: 'P2', body: T(
    'To position and price the offer, the owner needs to know what others sell and for roughly how much.',
    ['`practice/competitors.md` lists at least 8 offerings (consultancies, freelancers, eval platforms) with what they sell, the audience, and public pricing or "not public"',
     'A short "gaps we could own" section with at least 3 points', 'Every row cites a source with an access date'], 'M') },
  { title: 'Skills benchmark v1: what the market asks for vs. my profile', type: 'research', track: 'market', priority: 'P2', body: T(
    'The owner wants to know how they compare with what buyers and employers ask for in AI evaluation.',
    ['`practice/benchmark.md` samples at least 30 public job posts or RFPs mentioning LLM or AI evaluation and tabulates skill frequency',
     'It compares them with `practice/profile.md`; if the profile still has `TODO(owner)` entries, the ticket is moved to blocked with a question instead',
     'It lists the top 3 gaps, each with a concrete plan (a toolkit feature, a write-up or a course) and an effort estimate'], 'M') },
  { title: 'First 10 prospects (public signals only)', type: 'research', track: 'market', priority: 'P2', body: T(
    'The pipeline is empty. The owner needs well-researched organisations to approach.',
    ['Up to 10 `type:prospect` issues created, each with Organisation, Why they may need evaluation (a public signal with a link) and Sources; no personal contact details',
     '`practice/research/prospects-batch-1.md` summarises them with fit scores (1–5) and reasons',
     'No organisation is contacted; drafts are only written for prospects with a fit score of 3 or more'], 'M') },
  // ---- needs the owner (created, then blocked with a question)
  { title: 'Deploy the Eval clinic to Cloudflare', type: 'chore', track: 'build', priority: 'P1', block: 'Can you create a free Cloudflare account and add the secrets CLOUDFLARE_API_TOKEN, CLOUDFLARE_ACCOUNT_ID and the clinic ADMIN_TOKEN? Options: A) yes, then I run the first deploy; B) postpone and keep the clinic local. Recommend: A, because the clinic is the lead source.', body: T(
    'The clinic only produces leads once it is public.',
    ['`wrangler d1 create eval-clinic` done and its id set in `app/wrangler.toml`; secrets `ADMIN_TOKEN` and `VOTE_SALT` set',
     'The deploy workflow is green; `/healthz` returns ok on the public URL; `clinic_url` set in team.config.json by the owner']) },
  { title: 'Owner: complete practice/profile.md and the clinic offer wording', type: 'chore', track: 'ops', priority: 'P1', block: 'Please fill in the TODO(owner) entries in practice/profile.md and app/src/content.js (offer, headline, book-a-call link). Can you do it before the next stand-up? Options: A) you write them; B) Scout drafts them from your CV for you to edit. Recommend: B.', body: T(
    'Scout\'s benchmark, the outreach drafts and the clinic page all depend on an accurate profile and offer.',
    ['`practice/profile.md` has no `TODO(owner)` entries left', '`app/src/content.js` offer text confirmed by the owner']) },
  { title: 'Case study #1 from an existing project', type: 'case-study', track: 'market', priority: 'P3', block: 'Which past project can become the first public case study, and what may be disclosed? Options: A) one of the portfolio items in profile.md; B) a demo on a public dataset. Recommend: B now and A later, because it needs no permissions.', body: T(
    'Proof sells evaluation work better than claims.',
    ['`practice/case-studies/<slug>.md` follows `TEMPLATE.md` and contains only facts the owner confirmed', 'Sentinel verified every number against its source']) },
];

if (import.meta.url === `file://${process.argv[1]}`) {
  const cli = path.resolve(import.meta.dirname, '../scripts/board.mjs');
  const env = { ...process.env, CLAUDE_AGENT_ROLE: 'nova' };
  for (const s of SEED) {
    const f = path.join(os.tmpdir(), `seed-${Date.now()}.md`); fs.writeFileSync(f, s.body);
    const n = execFileSync('node', [cli, 'new', '--by', 'nova', '--title', s.title, '--type', s.type, '--track', s.track, '--priority', s.priority, '--body-file', f, '--note', 'seed backlog'], { env, encoding: 'utf8' }).trim();
    if (s.block) execFileSync('node', [cli, 'move', n, 'blocked', '--by', 'nova', '--note', s.block], { env });
    console.log(`#${n} ${s.block ? '[blocked] ' : ''}${s.title}`);
  }
}
