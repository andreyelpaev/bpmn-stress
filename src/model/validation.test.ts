import { describe, expect, it } from 'vitest';
import { createNode, createSequenceFlow, createStressDiagram } from './factories';
import { validateConnection } from './validation';
import { filterVisibleDiagram } from './viewport';
import type { ProcessDiagram } from './types';

function makeDiagram(): ProcessDiagram {
  const start = createNode('startEvent', { x: 0, y: 0 });
  const task = createNode('task', { x: 180, y: 0 });
  const end = createNode('endEvent', { x: 360, y: 0 });

  return {
    nodes: [start, task, end],
    edges: [createSequenceFlow(start.id, task.id)],
  };
}

describe('validateConnection', () => {
  it('allows a valid sequence flow', () => {
    const diagram = makeDiagram();
    const task = diagram.nodes.find((node) => node.kind === 'task')!;
    const end = diagram.nodes.find((node) => node.kind === 'endEvent')!;

    expect(validateConnection(diagram, task.id, end.id)).toEqual({ valid: true });
  });

  it('rejects invalid BPMN-like connections', () => {
    const diagram = makeDiagram();
    const start = diagram.nodes.find((node) => node.kind === 'startEvent')!;
    const task = diagram.nodes.find((node) => node.kind === 'task')!;
    const end = diagram.nodes.find((node) => node.kind === 'endEvent')!;

    expect(validateConnection(diagram, task.id, task.id)).toMatchObject({ valid: false });
    expect(validateConnection(diagram, end.id, task.id)).toMatchObject({ valid: false });
    expect(validateConnection(diagram, task.id, start.id)).toMatchObject({ valid: false });
    expect(validateConnection(diagram, start.id, task.id)).toMatchObject({ valid: false });
  });
});

describe('createStressDiagram', () => {
  it('creates a 1000 node stress diagram with a sequence chain', () => {
    const diagram = createStressDiagram(1000);

    expect(diagram.nodes).toHaveLength(1000);
    expect(diagram.edges).toHaveLength(999);
    expect(diagram.nodes[0].kind).toBe('startEvent');
    expect(diagram.nodes[999].kind).toBe('endEvent');
  });

  it('keeps only viewport elements mounted for large diagrams', () => {
    const diagram = createStressDiagram(1000);
    const result = filterVisibleDiagram(diagram.nodes, diagram.edges, {
      x: 0,
      y: 0,
      width: 1200,
      height: 800,
    });

    expect(result.visibleNodes.length).toBeLessThan(1000);
    expect(result.visibleEdges.length).toBeLessThan(999);
    expect(result.visibleNodes.length).toBeGreaterThan(0);
  });
});
