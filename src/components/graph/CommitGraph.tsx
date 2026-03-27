import { useRef, useEffect } from 'react';
import * as d3 from 'd3';
import { useGitStore } from '../../store/useGitStore';
import { useGraphLayout, NODE_RADIUS } from './useGraphLayout';
import type { GraphNode, GraphEdge } from '../../engine/types';
import styles from '../../styles/graph.module.css';

const LANE_COLORS = d3.schemeTableau10;
const TRANSITION_MS = 400;

function laneColor(lane: number): string {
  return LANE_COLORS[lane % LANE_COLORS.length];
}

function edgePath(
  from: GraphNode,
  to: GraphNode,
): string {
  if (from.lane === to.lane) {
    // Straight vertical line
    return `M ${from.x} ${from.y + NODE_RADIUS} L ${to.x} ${to.y - NODE_RADIUS}`;
  }
  // Bezier curve for cross-lane edges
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
      .attr('stroke-width', 2)
      .attr('stroke', (d) => laneColor(nodeMap[d.fromSHA]?.lane ?? 0))
      .attr('opacity', 0)
      .attr('d', (d) => edgePath(nodeMap[d.fromSHA], nodeMap[d.toSHA]))
      .transition()
      .duration(TRANSITION_MS)
      .attr('opacity', 1);

    edgeSel
      .transition()
      .duration(TRANSITION_MS)
      .attr('d', (d) => edgePath(nodeMap[d.fromSHA], nodeMap[d.toSHA]))
      .attr('stroke', (d) => laneColor(nodeMap[d.fromSHA]?.lane ?? 0));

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
      .attr('opacity', 0);

    // Circle
    enterNodes
      .append('circle')
      .attr('r', NODE_RADIUS)
      .attr('fill', (d) => laneColor(d.lane))
      .attr('stroke', (d) => (d.isHead ? '#fff' : 'transparent'))
      .attr('stroke-width', (d) => (d.isHead ? 3 : 0));

    // HEAD ring
    enterNodes
      .filter((d) => d.isHead)
      .append('circle')
      .attr('class', 'head-ring')
      .attr('r', NODE_RADIUS + 4)
      .attr('fill', 'none')
      .attr('stroke', '#f0c040')
      .attr('stroke-width', 2);

    // SHA label
    enterNodes
      .append('text')
      .attr('class', 'sha-label')
      .attr('x', NODE_RADIUS + 8)
      .attr('y', 4)
      .attr('font-size', '11px')
      .attr('font-family', 'monospace')
      .attr('fill', '#888')
      .text((d) => d.sha.slice(0, 7));

    // Commit message
    enterNodes
      .append('text')
      .attr('class', 'msg-label')
      .attr('x', NODE_RADIUS + 8)
      .attr('y', 16)
      .attr('font-size', '12px')
      .attr('font-family', 'system-ui, sans-serif')
      .attr('fill', '#ccc')
      .text((d) => d.commit.message.slice(0, 32) + (d.commit.message.length > 32 ? '…' : ''));

    // Branch badge(s)
    enterNodes.each(function (d) {
      const g = d3.select(this);
      let labelX = NODE_RADIUS + 8;
      const labelY = -14;
      for (const label of d.labels) {
        const isHead =
          gitState.HEAD.kind === 'branch' && gitState.HEAD.name === label;
        const bg = isHead ? '#f0c040' : laneColor(d.lane);
        const textWidth = label.length * 7 + 10;
        g.append('rect')
          .attr('x', labelX)
          .attr('y', labelY - 10)
          .attr('width', textWidth)
          .attr('height', 14)
          .attr('rx', 3)
          .attr('fill', bg)
          .attr('opacity', 0.9);
        g.append('text')
          .attr('x', labelX + 5)
          .attr('y', labelY)
          .attr('font-size', '10px')
          .attr('font-family', 'monospace')
          .attr('fill', '#111')
          .text(label);
        labelX += textWidth + 4;
      }
    });

    enterNodes
      .transition()
      .duration(TRANSITION_MS)
      .attr('transform', (d) => `translate(${d.x}, ${d.y})`)
      .attr('opacity', 1);

    // Update existing nodes
    const allNodes = nodeSel.merge(enterNodes);
    allNodes
      .transition()
      .duration(TRANSITION_MS)
      .attr('transform', (d) => `translate(${d.x}, ${d.y})`);

    // Update HEAD ring visibility
    allNodes.select('circle').attr('stroke', (d) => (d.isHead ? '#fff' : 'transparent'));

    nodeSel.exit().transition().duration(200).attr('opacity', 0).remove();
  }, [layout, gitState]);

  if (layout.nodes.length === 0) {
    return (
      <div className={styles.graphContainer}>
        <div className={styles.graphHeader}>
          <span className={styles.graphTitle}>Commit Graph</span>
        </div>
        <div className={styles.emptyGraph}>
          <p>Run <code>git init</code> then make commits to see the graph</p>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.graphContainer}>
      <div className={styles.graphHeader}>
        <span className={styles.graphTitle}>Commit Graph</span>
      </div>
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
