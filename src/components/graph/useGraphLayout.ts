import { useMemo } from 'react';
import type { GitState, GraphLayout, GraphNode, GraphEdge, SHA } from '../../engine/types';

const ROW_HEIGHT = 64;
const LANE_WIDTH = 52;
const NODE_RADIUS = 10;
const PADDING_TOP = 24;
const PADDING_LEFT = 24;

// Topological sort (Kahn's algorithm), most recent first
function topoSort(state: GitState, tips: SHA[]): SHA[] {
  // Build in-degree map for all reachable commits
  const reachable = new Set<SHA>();
  const queue = [...tips];
  while (queue.length > 0) {
    const sha = queue.shift()!;
    if (reachable.has(sha)) continue;
    reachable.add(sha);
    const c = state.commits[sha];
    if (c) for (const p of c.parentSHAs) queue.push(p);
  }

  // In-degree = number of children pointing to this node
  const childCount: Record<SHA, number> = {};
  for (const sha of reachable) childCount[sha] = 0;
  for (const sha of reachable) {
    const c = state.commits[sha];
    if (!c) continue;
    for (const p of c.parentSHAs) {
      if (reachable.has(p)) childCount[p] = (childCount[p] ?? 0) + 1;
    }
  }

  const sorted: SHA[] = [];
  const ready = [...tips].filter((t) => reachable.has(t));

  const visited = new Set<SHA>();
  const toProcess = [...ready];

  while (toProcess.length > 0) {
    const sha = toProcess.shift()!;
    if (visited.has(sha)) continue;
    visited.add(sha);
    sorted.push(sha);
    const c = state.commits[sha];
    if (!c) continue;
    for (const p of c.parentSHAs) {
      if (!visited.has(p) && reachable.has(p)) {
        toProcess.push(p);
      }
    }
  }

  return sorted;
}

// Assign each commit to a horizontal lane (column)
function assignLanes(state: GitState, sorted: SHA[]): Record<SHA, number> {
  const lanes: Record<SHA, number> = {};
  const freeLanes = new Set<number>();
  let nextLane = 0;

  // Build child map
  const children: Record<SHA, SHA[]> = {};
  for (const sha of sorted) {
    const c = state.commits[sha];
    if (!c) continue;
    for (const p of c.parentSHAs) {
      if (!children[p]) children[p] = [];
      children[p].push(sha);
    }
  }

  for (const sha of sorted) {
    if (lanes[sha] !== undefined) continue;

    // Try to inherit lane from first child
    const childList = children[sha] ?? [];
    const inheritLane = childList.find((c) => lanes[c] !== undefined && !isLaneUsedByOther(lanes, lanes[c], sha, sorted));

    let lane: number;
    if (inheritLane !== undefined && lanes[inheritLane] !== undefined) {
      lane = lanes[inheritLane];
    } else if (freeLanes.size > 0) {
      lane = Math.min(...freeLanes);
      freeLanes.delete(lane);
    } else {
      lane = nextLane++;
    }

    lanes[sha] = lane;

    // Free the lane when this is a root commit (no parents) or all parents already placed
    const c = state.commits[sha];
    if (!c || c.parentSHAs.length === 0) {
      freeLanes.add(lane);
    }
  }

  return lanes;
}

function isLaneUsedByOther(lanes: Record<SHA, number>, lane: number, excludeSHA: SHA, sorted: SHA[]): boolean {
  for (const sha of sorted) {
    if (sha !== excludeSHA && lanes[sha] === lane) return true;
  }
  return false;
}

export function useGraphLayout(state: GitState): GraphLayout {
  return useMemo(() => {
    if (!state.initialised || Object.keys(state.commits).length === 0) {
      return { nodes: [], edges: [], width: 200, height: 100 };
    }

    // Collect all branch tips
    const tips = Object.values(state.refs.heads).filter((sha) => state.commits[sha]);
    // Also add HEAD if detached
    if (state.HEAD.kind === 'detached' && state.commits[state.HEAD.sha]) {
      tips.push(state.HEAD.sha);
    }
    // Deduplicate
    const uniqueTips = [...new Set(tips)];

    const sorted = topoSort(state, uniqueTips);
    const lanes = assignLanes(state, sorted);

    const maxLane = Math.max(0, ...Object.values(lanes));

    // Build label map: sha -> [branch names]
    const labelMap: Record<SHA, string[]> = {};
    for (const [name, sha] of Object.entries(state.refs.heads)) {
      if (!labelMap[sha]) labelMap[sha] = [];
      labelMap[sha].push(name);
    }
    // HEAD label
    const headSHA =
      state.HEAD.kind === 'branch'
        ? state.refs.heads[state.HEAD.name]
        : state.HEAD.sha;

    const nodes: GraphNode[] = sorted.map((sha, index) => {
      const lane = lanes[sha] ?? 0;
      const x = PADDING_LEFT + lane * LANE_WIDTH + NODE_RADIUS;
      const y = PADDING_TOP + index * ROW_HEIGHT + NODE_RADIUS;
      return {
        sha,
        x,
        y,
        lane,
        commit: state.commits[sha],
        labels: labelMap[sha] ?? [],
        isHead: sha === headSHA,
      };
    });

    const nodeMap = Object.fromEntries(nodes.map((n) => [n.sha, n]));
    const edges: GraphEdge[] = [];

    for (const node of nodes) {
      const c = state.commits[node.sha];
      if (!c) continue;
      for (const parentSHA of c.parentSHAs) {
        if (nodeMap[parentSHA]) {
          edges.push({
            id: `${node.sha}-${parentSHA}`,
            fromSHA: node.sha,
            toSHA: parentSHA,
          });
        }
      }
    }

    const width = PADDING_LEFT + (maxLane + 1) * LANE_WIDTH + 200; // extra room for labels
    const height = PADDING_TOP + sorted.length * ROW_HEIGHT + PADDING_TOP;

    return { nodes, edges, width, height };
  }, [state]);
}

export { ROW_HEIGHT, LANE_WIDTH, NODE_RADIUS, PADDING_LEFT, PADDING_TOP };
