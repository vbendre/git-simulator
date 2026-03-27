import { useRef, useEffect } from 'react';
import * as d3 from 'd3';
import { useGitStore } from '../../store/useGitStore';
import { useGraphLayout, NODE_RADIUS } from './useGraphLayout';
import type { GraphNode, GraphEdge } from '../../engine/types';
import styles from '../../styles/graph.module.css';

// Design-system lane colors (vivid, distinct)
const LANE_COLORS = [
  '#60a5fa', // blue
  '#a78bfa', // purple
  '#34d399', // green
  '#fb923c', // orange
  '#22d3ee', // teal
  '#fbbf24', // yellow
  '#f472b6', // pink
  '#818cf8', // indigo
];

const TRANSITION_MS = 400;

function laneColor(lane: number): string {
  return LANE_COLORS[lane % LANE_COLORS.length];
}

function edgePath(from: GraphNode, to: GraphNode): string {
  if (from.lane === to.lane) {
    return `M ${from.x} ${from.y + NODE_RADIUS} L ${to.x} ${to.y - NODE_RADIUS}`;
  }
  const midY = (from.y + to.y) / 2;
  return `M ${from.x} ${from.y + NODE_RADIUS} C ${from.x} ${midY}, ${to.x} ${midY}, ${to.x} ${to.y - NODE_RADIUS}`;
}

export function CommitGraph() {
  const { gitState } = useGitStore();
  const layout = useGraphLayout(gitState);
  const svgRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    const svg = d3.select(svgRef.current);
    const nodeMap = Object.fromEntries(layout.nodes.map((n) => [n.sha, n]));

    // --- Edges ---
    const edgeData = layout.edges.filter(
      (e) => nodeMap[e.fromSHA] && nodeMap[e.toSHA],
    );

    const edgeSel = svg
      .select<SVGGElement>('.edges')
      .selectAll<SVGPathElement, GraphEdge>('path')
      .data(edgeData, (d) => d.id);

    edgeSel
      .enter()
      .append('path')
      .attr('fill', 'none')
      .attr('stroke-width', 2.5)
      .attr('stroke', (d) => laneColor(nodeMap[d.fromSHA]?.lane ?? 0))
      .attr('opacity', 0)
      .attr('d', (d) => edgePath(nodeMap[d.fromSHA], nodeMap[d.toSHA]))
      .transition()
      .duration(TRANSITION_MS)
      .attr('opacity', 0.7);

    edgeSel
      .transition()
      .duration(TRANSITION_MS)
      .attr('d', (d) => edgePath(nodeMap[d.fromSHA], nodeMap[d.toSHA]))
      .attr('stroke', (d) => laneColor(nodeMap[d.fromSHA]?.lane ?? 0))
      .attr('opacity', 0.7);

    edgeSel.exit().transition().duration(200).attr('opacity', 0).remove();

    // --- Nodes ---
    const nodeSel = svg
      .select<SVGGElement>('.nodes')
      .selectAll<SVGGElement, GraphNode>('g.commit-node')
      .data(layout.nodes, (d) => d.sha);

    const enterNodes = nodeSel
      .enter()
      .append('g')
      .attr('class', 'commit-node')
      .attr('transform', (d) => `translate(${d.x}, ${d.y + 60})`)
      .attr('opacity', 0)
      .style('filter', (d) =>
        d.isHead
          ? `drop-shadow(0 0 8px #fbbf24)`
          : `drop-shadow(0 0 6px ${laneColor(d.lane)})`,
      );

    // Outer HEAD ring (gold, behind circle)
    enterNodes
      .filter((d) => d.isHead)
      .append('circle')
      .attr('class', 'head-outer')
      .attr('r', NODE_RADIUS + 5)
      .attr('fill', 'none')
      .attr('stroke', '#fbbf24')
      .attr('stroke-width', 2)
      .attr('opacity', 0.6);

    // Main circle
    enterNodes
      .append('circle')
      .attr('r', (d) => (d.isHead ? NODE_RADIUS + 2 : NODE_RADIUS))
      .attr('fill', (d) => laneColor(d.lane))
      .attr('stroke', '#1a1d27')
      .attr('stroke-width', 2);

    // Inner highlight dot
    enterNodes
      .append('circle')
      .attr('r', (d) => (d.isHead ? 4 : 3))
      .attr('fill', 'rgba(255,255,255,0.45)');

    // SHA label
    enterNodes
      .append('text')
      .attr('class', 'sha-label')
      .attr('x', NODE_RADIUS + 10)
      .attr('y', 3)
      .attr('font-size', '11px')
      .attr('font-family', 'JetBrains Mono, Fira Code, monospace')
      .attr('fill', '#4e5a78')
      .text((d) => d.sha.slice(0, 7));

    // Commit message
    enterNodes
      .append('text')
      .attr('class', 'msg-label')
      .attr('x', NODE_RADIUS + 10)
      .attr('y', 16)
      .attr('font-size', '12px')
      .attr('font-family', 'Inter, system-ui, sans-serif')
      .attr('fill', '#94a3b8')
      .text((d) => d.commit.message.slice(0, 30) + (d.commit.message.length > 30 ? '…' : ''));

    // Branch badge pills
    enterNodes.each(function (d) {
      const g = d3.select(this);
      let labelX = NODE_RADIUS + 10;
      const labelY = -18;
      for (const label of d.labels) {
        const isHEAD =
          gitState.HEAD.kind === 'branch' && gitState.HEAD.name === label;
        const bg = isHEAD ? '#fbbf24' : laneColor(d.lane);
        const textColor = isHEAD ? '#1a1d27' : '#0f1117';
        const charWidth = 6.5;
        const pillPad = 8;
        const textWidth = label.length * charWidth + pillPad * 2;
        const pillH = 16;
        g.append('rect')
          .attr('x', labelX)
          .attr('y', labelY - pillH + 3)
          .attr('width', textWidth)
          .attr('height', pillH)
          .attr('rx', pillH / 2)
          .attr('fill', bg)
          .attr('opacity', 0.92);
        g.append('text')
          .attr('x', labelX + pillPad)
          .attr('y', labelY - 2)
          .attr('font-size', '10px')
          .attr('font-family', 'JetBrains Mono, Fira Code, monospace')
          .attr('font-weight', '600')
          .attr('fill', textColor)
          .text(label);
        labelX += textWidth + 4;
      }
    });

    enterNodes
      .transition()
      .duration(TRANSITION_MS)
      .attr('transform', (d) => `translate(${d.x}, ${d.y})`)
      .attr('opacity', 1);

    // Update existing nodes position
    nodeSel
      .merge(enterNodes)
      .transition()
      .duration(TRANSITION_MS)
      .attr('transform', (d) => `translate(${d.x}, ${d.y})`);

    // Update glow & HEAD ring on state change
    nodeSel.style('filter', (d) =>
      d.isHead
        ? `drop-shadow(0 0 8px #fbbf24)`
        : `drop-shadow(0 0 6px ${laneColor(d.lane)})`,
    );

    nodeSel.exit().transition().duration(200).attr('opacity', 0).remove();
  }, [layout, gitState]);

  if (layout.nodes.length === 0) {
    return (
      <div className={styles.graphContainer}>
        <div className={styles.emptyGraph}>
          <div className={styles.emptyCard}>
            <div className={styles.emptyIcon}>🌿</div>
            <h4>No commits yet</h4>
            <p>Run these commands to get started:</p>
            <div className={styles.emptySteps}>
              <div className={styles.emptyStep}>
                <span className={styles.stepNum}>1</span>
                <code>git init</code>
              </div>
              <div className={styles.emptyStep}>
                <span className={styles.stepNum}>2</span>
                <code>git add .</code>
              </div>
              <div className={styles.emptyStep}>
                <span className={styles.stepNum}>3</span>
                <code>git commit -m "init"</code>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.graphContainer}>
      <div className={styles.graphScroll}>
        <svg
          ref={svgRef}
          width={layout.width}
          height={layout.height}
          className={styles.svg}
        >
          <g className="edges" />
          <g className="nodes" />
        </svg>
      </div>
    </div>
  );
}
