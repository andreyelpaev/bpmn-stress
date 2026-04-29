import type { BpmnNode, SequenceFlow } from './types';
import { getNodeSize } from './validation';

export type ViewportBounds = {
  x: number;
  y: number;
  width: number;
  height: number;
};

export const LARGE_DIAGRAM_THRESHOLD = 350;

const VIEWPORT_PADDING = 900;

export function nodeIntersectsViewport(node: BpmnNode, viewport: ViewportBounds): boolean {
  const size = getNodeSize(node.kind);
  const left = viewport.x - VIEWPORT_PADDING;
  const right = viewport.x + viewport.width + VIEWPORT_PADDING;
  const top = viewport.y - VIEWPORT_PADDING;
  const bottom = viewport.y + viewport.height + VIEWPORT_PADDING;

  return (
    node.position.x + size.width >= left &&
    node.position.x <= right &&
    node.position.y + size.height >= top &&
    node.position.y <= bottom
  );
}

export function filterVisibleDiagram(
  nodes: BpmnNode[],
  edges: SequenceFlow[],
  viewport: ViewportBounds | null,
) {
  if (!viewport || nodes.length <= LARGE_DIAGRAM_THRESHOLD) {
    return { visibleNodes: nodes, visibleEdges: edges };
  }

  const visibleNodes = nodes.filter((node) => nodeIntersectsViewport(node, viewport));
  const visibleNodeIds = new Set(visibleNodes.map((node) => node.id));

  return {
    visibleNodes,
    visibleEdges: edges.filter((edge) => visibleNodeIds.has(edge.source) && visibleNodeIds.has(edge.target)),
  };
}
