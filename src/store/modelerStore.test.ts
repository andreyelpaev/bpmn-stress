import { beforeEach, describe, expect, it } from 'vitest';
import { useModelerStore } from './modelerStore';
import type { ProcessDiagram } from '../model/types';

const diagram: ProcessDiagram = {
  nodes: [
    {
      id: 'start',
      kind: 'startEvent',
      label: 'Start',
      position: { x: 0, y: 0 },
      properties: {},
    },
    {
      id: 'task',
      kind: 'task',
      label: 'Task',
      position: { x: 200, y: 0 },
      properties: {},
    },
    {
      id: 'end',
      kind: 'endEvent',
      label: 'End',
      position: { x: 400, y: 0 },
      properties: {},
    },
  ],
  edges: [{ id: 'flow-1', source: 'start', target: 'task' }],
};

describe('modelerStore', () => {
  beforeEach(() => {
    useModelerStore.getState().loadDiagram(diagram);
  });

  it('adds valid connections and supports undo/redo', () => {
    useModelerStore.getState().connect('task', 'end');

    expect(useModelerStore.getState().diagram.edges).toHaveLength(2);
    expect(useModelerStore.getState().selected).toMatchObject({ type: 'edge' });

    useModelerStore.getState().undo();
    expect(useModelerStore.getState().diagram.edges).toHaveLength(1);

    useModelerStore.getState().redo();
    expect(useModelerStore.getState().diagram.edges).toHaveLength(2);
  });

  it('deletes selected nodes with connected edges', () => {
    useModelerStore.getState().setSelected({ type: 'node', id: 'task' });
    useModelerStore.getState().deleteSelection();

    const state = useModelerStore.getState();
    expect(state.diagram.nodes.map((node) => node.id)).toEqual(['start', 'end']);
    expect(state.diagram.edges).toEqual([]);
  });
});

