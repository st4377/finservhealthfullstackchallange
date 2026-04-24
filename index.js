const express = require('express');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());

// ─── IDENTITY ────────────────────────────────────────────────────────────────
const USER_ID = "yourname_ddmmyyyy";          // ← REPLACE with your name_dob
const EMAIL_ID = "you@srmist.edu.in";          // ← REPLACE with your college email
const COLLEGE_ROLL = "RA2111003010001";         // ← REPLACE with your roll number

// ─── VALIDATION ──────────────────────────────────────────────────────────────
const EDGE_REGEX = /^[A-Z]->[A-Z]$/;

function validateAndPartition(data) {
  const valid = [];
  const invalid = [];
  const seen = new Set();
  const duplicates = [];

  for (let raw of data) {
    const entry = typeof raw === 'string' ? raw.trim() : String(raw).trim();

    // Check format
    if (!EDGE_REGEX.test(entry)) {
      invalid.push(entry);
      continue;
    }

    const [parent, child] = entry.split('->');

    // Self-loop check
    if (parent === child) {
      invalid.push(entry);
      continue;
    }

    // Duplicate check
    if (seen.has(entry)) {
      if (!duplicates.includes(entry)) duplicates.push(entry);
      continue;
    }

    seen.add(entry);
    valid.push({ parent, child, raw: entry });
  }

  return { valid, invalid, duplicates };
}

// ─── GRAPH BUILDING ───────────────────────────────────────────────────────────
function buildGraph(edges) {
  const childOf = new Map();   // child -> parent (first-wins for multi-parent)
  const children = new Map();  // parent -> [children]
  const allNodes = new Set();

  for (const { parent, child } of edges) {
    allNodes.add(parent);
    allNodes.add(child);

    // Multi-parent: first edge wins
    if (!childOf.has(child)) {
      childOf.set(child, parent);
    }

    if (!children.has(parent)) children.set(parent, []);
    // Only add child under this parent if this parent won the childOf race
    if (childOf.get(child) === parent) {
      children.get(parent).push(child);
    }
  }

  return { childOf, children, allNodes };
}

// ─── CONNECTED COMPONENTS ────────────────────────────────────────────────────
function getComponents(childOf, children, allNodes) {
  const visited = new Set();
  const components = [];

  // Build adjacency (undirected) for grouping
  const adj = new Map();
  for (const n of allNodes) adj.set(n, new Set());
  for (const [child, parent] of childOf.entries()) {
    adj.get(child).add(parent);
    adj.get(parent).add(child);
  }

  for (const node of allNodes) {
    if (visited.has(node)) continue;
    const component = new Set();
    const queue = [node];
    while (queue.length) {
      const cur = queue.shift();
      if (visited.has(cur)) continue;
      visited.add(cur);
      component.add(cur);
      for (const nb of (adj.get(cur) || [])) {
        if (!visited.has(nb)) queue.push(nb);
      }
    }
    components.push(component);
  }

  return components;
}

// ─── CYCLE DETECTION (DFS) ───────────────────────────────────────────────────
function hasCycle(nodes, children) {
  const WHITE = 0, GRAY = 1, BLACK = 2;
  const color = new Map();
  for (const n of nodes) color.set(n, WHITE);

  function dfs(node) {
    color.set(node, GRAY);
    for (const child of (children.get(node) || [])) {
      if (!color.has(child)) continue;
      if (color.get(child) === GRAY) return true;
      if (color.get(child) === WHITE && dfs(child)) return true;
    }
    color.set(node, BLACK);
    return false;
  }

  for (const n of nodes) {
    if (color.get(n) === WHITE) {
      if (dfs(n)) return true;
    }
  }
  return false;
}

// ─── TREE BUILDER ────────────────────────────────────────────────────────────
function buildTree(node, children) {
  const result = {};
  for (const child of (children.get(node) || [])) {
    result[child] = buildTree(child, children);
  }
  return result;
}

function treeDepth(node, children) {
  const kids = children.get(node) || [];
  if (kids.length === 0) return 1;
  return 1 + Math.max(...kids.map(c => treeDepth(c, children)));
}

// ─── MAIN HANDLER ────────────────────────────────────────────────────────────
app.post('/bfhl', (req, res) => {
  try {
    const { data } = req.body;

    if (!Array.isArray(data)) {
      return res.status(400).json({ error: 'data must be an array' });
    }

    const { valid, invalid: invalid_entries, duplicates: duplicate_edges } = validateAndPartition(data);
    const { childOf, children, allNodes } = buildGraph(valid);

    const components = getComponents(childOf, children, allNodes);
    const hierarchies = [];

    for (const component of components) {
      // Find roots: nodes not appearing as child
      const roots = [...component].filter(n => !childOf.has(n) || !component.has(childOf.get(n)));
      const root = roots.length > 0
        ? roots.sort()[0]
        : [...component].sort()[0]; // pure cycle: lex smallest

      const cyclic = hasCycle(component, children);

      if (cyclic) {
        hierarchies.push({ root, tree: {}, has_cycle: true });
      } else {
        const tree = { [root]: buildTree(root, children) };
        const depth = treeDepth(root, children);
        hierarchies.push({ root, tree, depth });
      }
    }

    // Sort hierarchies: non-cyclic first, then by root lex
    hierarchies.sort((a, b) => {
      if (!!a.has_cycle !== !!b.has_cycle) return a.has_cycle ? 1 : -1;
      return a.root.localeCompare(b.root);
    });

    // Summary
    const nonCyclic = hierarchies.filter(h => !h.has_cycle);
    const total_trees = nonCyclic.length;
    const total_cycles = hierarchies.filter(h => h.has_cycle).length;

    let largest_tree_root = '';
    if (nonCyclic.length > 0) {
      nonCyclic.sort((a, b) => {
        if (b.depth !== a.depth) return b.depth - a.depth;
        return a.root.localeCompare(b.root);
      });
      largest_tree_root = nonCyclic[0].root;
    }

    return res.json({
      user_id: USER_ID,
      email_id: EMAIL_ID,
      college_roll_number: COLLEGE_ROLL,
      hierarchies,
      invalid_entries,
      duplicate_edges,
      summary: { total_trees, total_cycles, largest_tree_root }
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

app.get('/', (req, res) => res.json({ status: 'BFHL API running', endpoint: 'POST /bfhl' }));

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));