import { nanoid } from 'nanoid';
import type { BpmnNode, BpmnNodeKind, Point, ProcessDiagram, SequenceFlow } from './types';

const defaultLabels: Record<BpmnNodeKind, string> = {
  startEvent: 'Старт',
  endEvent: 'Финиш',
  task: 'Задача',
  exclusiveGateway: 'XOR',
  parallelGateway: 'AND',
};

export function createNode(kind: BpmnNodeKind, position: Point): BpmnNode {
  return {
    id: nanoid(10),
    kind,
    label: defaultLabels[kind],
    position,
    properties: {},
  };
}

export function createSequenceFlow(source: string, target: string): SequenceFlow {
  return {
    id: nanoid(10),
    source,
    target,
  };
}

export function createInitialDiagram(): ProcessDiagram {
  const start = createNode('startEvent', { x: 120, y: 220 });
  const task = createNode('task', { x: 340, y: 200 });
  const gateway = createNode('exclusiveGateway', { x: 610, y: 210 });
  const end = createNode('endEvent', { x: 840, y: 220 });

  return {
    nodes: [start, task, gateway, end],
    edges: [
      createSequenceFlow(start.id, task.id),
      createSequenceFlow(task.id, gateway.id),
      createSequenceFlow(gateway.id, end.id),
    ],
  };
}

export function createStressDiagram(nodeCount = 1000): ProcessDiagram {
  const safeCount = Math.max(2, nodeCount);
  const columns = 40;
  const horizontalGap = 210;
  const verticalGap = 132;

  const nodes: BpmnNode[] = Array.from({ length: safeCount }, (_, index) => {
    const isFirst = index === 0;
    const isLast = index === safeCount - 1;
    const kind: BpmnNodeKind = isFirst ? 'startEvent' : isLast ? 'endEvent' : 'task';
    const node = createNode(kind, {
      x: (index % columns) * horizontalGap,
      y: Math.floor(index / columns) * verticalGap,
    });

    return {
      ...node,
      label: isFirst ? 'Старт' : isLast ? 'Финиш' : `Задача ${index}`,
    };
  });

  const edges: SequenceFlow[] = nodes.slice(0, -1).map((node, index) => ({
    ...createSequenceFlow(node.id, nodes[index + 1].id),
    label: undefined,
  }));

  return { nodes, edges };
}
