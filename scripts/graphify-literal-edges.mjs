#!/usr/bin/env node
/**
 * Re-attach the literal cross-layer edges graphify cannot see.
 *
 * graphify's AST pass models imports and calls; its semantic pass models
 * concepts. Neither reads a backticked path in prose ("`src/file-snapshots.js`")
 * or a shell command in a workflow ("run: pnpm run check"), so the docs and the
 * code drift into separate components. This script scans the literal text and
 * emits `references` edges with EXTRACTED confidence - the evidence is the text,
 * nothing is inferred.
 *
 *   node scripts/graphify-literal-edges.mjs            # emit graphify-out/literal-edges.json
 *   node scripts/graphify-literal-edges.mjs --apply    # merge + re-cluster + rebuild report/html
 *
 * `--apply` is idempotent: edges already present in graph.json are skipped, so
 * running it twice adds nothing.
 *
 * Re-run this after any graphify `--update` / full rebuild: a re-extraction
 * replaces the doc-side node set and drops these edges with it.
 */
import { readFileSync, writeFileSync, existsSync, copyFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(ROOT, 'graphify-out');
const GRAPH = join(OUT, 'graph.json');
const EDGES_OUT = join(OUT, 'literal-edges.json');

const argv = process.argv.slice(2);
const APPLY = argv.includes('--apply');
const quiet = argv.includes('--quiet');
const graphifyFlag = argv.indexOf('--graphify');
const GRAPHIFY = graphifyFlag === -1 ? 'graphify' : argv[graphifyFlag + 1];

const DOC_TYPES = new Set(['document', 'concept', 'rationale']);
const PATH_RE = /`([A-Za-z0-9_./-]+?\.(?:js|mjs|cjs|json|ya?ml|md|html))`/g;
const CMD_RE = /\b(?:pnpm|npm)\s+(?:run\s+)?([a-z]+)/g;
const HEAD_RE = /^#{1,4}\s+(.+)$/;
const SCRIPT_KEYS = ['build', 'check', 'test', 'release'];
const STOP = new Set(
  'the and for with from that this into when only must before after your each same have never about other more keep does they then than over under make made also its are not all can will any may via one'.split(' '),
);

if (!existsSync(GRAPH)) {
  console.error('graphify-out/graph.json not found - run /graphify first.');
  process.exit(1);
}

const graph = JSON.parse(readFileSync(GRAPH, 'utf8'));
const nodes = graph.nodes ?? [];
const links = graph.links ?? graph.edges ?? [];

// Selection must not depend on the graph's current edges: a strip/re-apply
// cycle would otherwise move owners and emit different pairs each run.
const byId = new Map(nodes.map((n) => [n.id, n]));
const byFile = new Map();
for (const n of nodes) {
  const f = (n.source_file ?? '').replace(/\\/g, '/');
  if (!f) continue;
  if (!byFile.has(f)) byFile.set(f, []);
  byFile.get(f).push(n);
}

const moduleNode = (path) => {
  const cands = byFile.get(path);
  if (!cands?.length) return undefined;
  const base = path.split('/').pop();
  const exact = cands.filter((c) => c.label === base);
  return (exact.length ? exact : cands).slice().sort((a, b) => a.id.localeCompare(b.id))[0];
};

const words = (s) => new Set((s.toLowerCase().match(/[a-z0-9]{4,}/g) ?? []).filter((w) => !STOP.has(w)));

const seen = new Set();
for (const e of links) {
  seen.add(e.source + '\u0000' + e.target);
  seen.add(e.target + '\u0000' + e.source);
}

const scriptNode = {};
for (const n of byFile.get('package.json') ?? []) {
  if (SCRIPT_KEYS.includes(n.label)) scriptNode[n.label] = n;
}

const edges = [];
const perFile = new Map();

function addEdge(src, tgt, sourceFile, line) {
  if (!src || !tgt || src.id === tgt.id) return;
  const key = src.id + '\u0000' + tgt.id;
  if (seen.has(key)) return;
  seen.add(key);
  seen.add(tgt.id + '\u0000' + src.id);
  edges.push({
    source: src.id,
    target: tgt.id,
    relation: 'references',
    confidence: 'EXTRACTED',
    confidence_score: 1.0,
    source_file: sourceFile,
    source_location: 'L' + line,
    weight: 1.0,
    _origin: 'literal',
  });
  perFile.set(sourceFile, (perFile.get(sourceFile) ?? 0) + 1);
}

for (const [path, fileNodes] of [...byFile.entries()].sort(([a], [b]) => a.localeCompare(b))) {
  const isYaml = /\.ya?ml$/.test(path);
  const docNodes = fileNodes.filter((n) => DOC_TYPES.has(n.file_type));
  if (!isYaml && !(docNodes.length && /\.(md|html|txt)$/.test(path))) continue;

  const abs = join(ROOT, path);
  if (!existsSync(abs)) continue;

  const owners = (isYaml ? fileNodes : docNodes).slice().sort((a, b) => a.id.localeCompare(b.id));
  const fallback = owners[0];
  const yamlOwner = isYaml ? moduleNode(path) : undefined;
  if (isYaml && !yamlOwner) continue;

  const lines = readFileSync(abs, 'utf8').split(/\r?\n/);
  let heading = '';
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    const h = HEAD_RE.exec(line);
    if (h) heading = h[1];

    const targets = [];
    if (!isYaml) {
      for (const m of line.matchAll(PATH_RE)) {
        const p = m[1].replace(/^\.\//, '');
        if (p.includes('*') || !byFile.has(p)) continue;
        const t = moduleNode(p);
        if (t) targets.push(t);
      }
    } else {
      for (const m of line.matchAll(CMD_RE)) {
        const t = scriptNode[m[1]];
        if (t) targets.push(t);
      }
    }
    if (!targets.length) continue;

    let owner = yamlOwner;
    if (!owner) {
      const ctx = words([heading, ...lines.slice(Math.max(0, i - 2), i + 3)].join(' '));
      let best;
      let bestScore = 0;
      for (const n of owners) {
        const score = [...words(n.label)].filter((w) => ctx.has(w)).length;
        if (score > bestScore) {
          bestScore = score;
          best = n;
        }
      }
      owner = best ?? fallback;
    }
    for (const t of targets) addEdge(owner, t, path, i + 1);
  }
}

writeFileSync(EDGES_OUT, JSON.stringify(edges, null, 1) + '\n', 'utf8');

if (!quiet) {
  console.log('literal edges: ' + edges.length + ' -> ' + EDGES_OUT.replace(ROOT + '/', '').replace(/\\/g, '/'));
  for (const [f, n] of [...perFile.entries()].sort()) console.log('  ' + f + '  ' + n);
}

if (!APPLY) {
  if (!quiet) console.log('(read-only; pass --apply to merge, re-cluster and rebuild the report)');
  process.exit(0);
}

if (!edges.length) {
  if (!quiet) console.log('nothing to merge - graph already carries every literal edge');
  process.exit(0);
}

copyFileSync(GRAPH, join(OUT, '.graph.json.before-literal'));
graph.links = [...links, ...edges];
graph.edges = graph.links;
writeFileSync(GRAPH, JSON.stringify(graph, null, 2) + '\n', 'utf8');
if (!quiet) console.log('merged into graph.json (' + links.length + ' -> ' + graph.links.length + ' edges)');

const run = (args) => {
  const needsShell = /\.(cmd|bat)$/i.test(GRAPHIFY);
  const res = spawnSync(GRAPHIFY, args, { cwd: ROOT, stdio: 'inherit', shell: needsShell });
  if (res.status !== 0) {
    console.error('graphify ' + args.join(' ') + ' failed with exit code ' + res.status);
    process.exit(res.status ?? 1);
  }
};

run(['cluster-only', '.', '--no-viz']);
run(['export', 'html']);
if (!quiet) console.log('graph.json, GRAPH_REPORT.md and graph.html rebuilt');
