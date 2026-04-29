import { create } from 'zustand';
import {
  createInitialDiagram,
  createNode,
  createSequenceFlow,
  createStressDiagram,
} from '../model/factories';
import { getNodeSize, validateConnection } from '../model/validation';
import type {
  BpmnNode,
  BpmnNodeKind,
  ElementId,
  Point,
  ProcessDiagram,
  SelectedElement,
  SequenceFlow,
} from '../model/types';

type ModelerSnapshot = {
  diagram: ProcessDiagram;
  selected: SelectedElement;
};

type ModelerState = ModelerSnapshot & {
  past: ModelerSnapshot[];
  future: ModelerSnapshot[];
  connectionError: string | null;
  loadDiagram: (diagram: ProcessDiagram) => void;
  loadStressDiagram: (nodeCount?: number) => void;
  setSelected: (selected: SelectedElement) => void;
  addNode: (kind: BpmnNodeKind, position: Point) => void;
  appendNode: (sourceId: ElementId, kind: BpmnNodeKind) => void;
  commitNodeMove: (nodeId: ElementId, from: Point, to: Point) => void;
  moveNode: (nodeId: ElementId, position: Point) => void;
  updateNode: (nodeId: ElementId, patch: Partial<Pick<BpmnNode, 'label' | 'properties'>>) => void;
  updateEdge: (edgeId: ElementId, patch: Partial<Pick<SequenceFlow, 'label' | 'condition'>>) => void;
  connect: (sourceId: ElementId | null | undefined, targetId: ElementId | null | undefined) => void;
  deleteSelection: () => void;
  undo: () => void;
  redo: () => void;
};

const initialDiagram = createInitialDiagram();

function cloneSnapshot(snapshot: ModelerSnapshot): ModelerSnapshot {
  return {
    diagram: {
      nodes: snapshot.diagram.nodes.map((node) => ({
        ...node,
        position: { ...node.position },
        properties: { ...node.properties },
      })),
      edges: snapshot.diagram.edges.map((edge) => ({ ...edge })),
    },
    selected: snapshot.selected ? { ...snapshot.selected } : null,
  };
}

function commit(
  state: ModelerState,
  updater: (snapshot: ModelerSnapshot) => ModelerSnapshot,
): Partial<ModelerState> {
  const current = cloneSnapshot({ diagram: state.diagram, selected: state.selected });
  const next = updater(current);

  return {
    ...next,
    past: [...state.past, cloneSnapshot({ diagram: state.diagram, selected: state.selected })],
    future: [],
    connectionError: null,
  };
}

export const useModelerStore = create<ModelerState>((set) => ({
  diagram: initialDiagram,
  selected: null,
  past: [],
  future: [],
  connectionError: null,

  loadDiagram: (diagram) =>
    set({
      diagram: cloneSnapshot({ diagram, selected: null }).diagram,
      selected: null,
      past: [],
      future: [],
      connectionError: null,
    }),

  loadStressDiagram: (nodeCount = 1000) =>
    set({
      diagram: createStressDiagram(nodeCount),
      selected: null,
      past: [],
      future: [],
      connectionError: null,
    }),

  setSelected: (selected) => set({ selected }),

  addNode: (kind, position) =>
    set((state) =>
      commit(state, ({ diagram }) => {
        const node = createNode(kind, position);
        return {
          diagram: { ...diagram, nodes: [...diagram.nodes, node] },
          selected: { type: 'node', id: node.id },
        };
      }),
    ),

  appendNode: (sourceId, kind) =>
    set((state) =>
      commit(state, ({ diagram }) => {
        const source = diagram.nodes.find((node) => node.id === sourceId);

        if (!source || source.kind === 'endEvent') {
          return { diagram, selected: { type: 'node', id: sourceId } };
        }

        const sourceSize = getNodeSize(source.kind);
        const node = createNode(kind, {
          x: source.position.x + sourceSize.width + 130,
          y: source.position.y,
        });
        const edge = createSequenceFlow(source.id, node.id);

        return {
          diagram: {
            nodes: [...diagram.nodes, node],
            edges: [...diagram.edges, edge],
          },
          selected: { type: 'node', id: node.id },
        };
      }),
    ),

  commitNodeMove: (nodeId, from, to) =>
    set((state) => {
      if (from.x === to.x && from.y === to.y) {
        return {};
      }

      const beforeDiagram = {
        ...state.diagram,
        nodes: state.diagram.nodes.map((node) =>
          node.id === nodeId ? { ...node, position: from } : node,
        ),
      };

      return {
        diagram: {
          ...state.diagram,
          nodes: state.diagram.nodes.map((node) =>
            node.id === nodeId ? { ...node, position: to } : node,
          ),
        },
        past: [...state.past, cloneSnapshot({ diagram: beforeDiagram, selected: state.selected })],
        future: [],
        connectionError: null,
      };
    }),

  moveNode: (nodeId, position) =>
    set((state) =>
      commit(state, ({ diagram, selected }) => ({
        selected,
        diagram: {
          ...diagram,
          nodes: diagram.nodes.map((node) => (node.id === nodeId ? { ...node, position } : node)),
        },
      })),
    ),

  updateNode: (nodeId, patch) =>
    set((state) =>
      commit(state, ({ diagram, selected }) => ({
        selected,
        diagram: {
          ...diagram,
          nodes: diagram.nodes.map((node) =>
            node.id === nodeId
              ? {
                  ...node,
                  ...patch,
                  properties: patch.properties ? { ...patch.properties } : node.properties,
                }
              : node,
          ),
        },
      })),
    ),

  updateEdge: (edgeId, patch) =>
    set((state) =>
      commit(state, ({ diagram, selected }) => ({
        selected,
        diagram: {
          ...diagram,
          edges: diagram.edges.map((edge) => (edge.id === edgeId ? { ...edge, ...patch } : edge)),
        },
      })),
    ),

  connect: (sourceId, targetId) =>
    set((state) => {
      const validation = validateConnection(state.diagram, sourceId, targetId);

      if (!validation.valid) {
        return { connectionError: validation.reason };
      }

      return commit(state, ({ diagram }) => {
        const edge = createSequenceFlow(sourceId!, targetId!);

        return {
          diagram: {
            ...diagram,
            edges: [...diagram.edges, edge],
          },
          selected: { type: 'edge', id: edge.id },
        };
      });
    }),

  deleteSelection: () =>
    set((state) =>
      commit(state, ({ diagram, selected }) => {
        if (!selected) {
          return { diagram, selected };
        }

        if (selected.type === 'edge') {
          return {
            selected: null,
            diagram: {
              ...diagram,
              edges: diagram.edges.filter((edge) => edge.id !== selected.id),
            },
          };
        }

        return {
          selected: null,
          diagram: {
            nodes: diagram.nodes.filter((node) => node.id !== selected.id),
            edges: diagram.edges.filter(
              (edge) => edge.source !== selected.id && edge.target !== selected.id,
            ),
          },
        };
      }),
    ),

  undo: () =>
    set((state) => {
      const previous = state.past.at(-1);

      if (!previous) {
        return {};
      }

      return {
        ...cloneSnapshot(previous),
        past: state.past.slice(0, -1),
        future: [cloneSnapshot({ diagram: state.diagram, selected: state.selected }), ...state.future],
        connectionError: null,
      };
    }),

  redo: () =>
    set((state) => {
      const next = state.future[0];

      if (!next) {
        return {};
      }

      return {
        ...cloneSnapshot(next),
        past: [...state.past, cloneSnapshot({ diagram: state.diagram, selected: state.selected })],
        future: state.future.slice(1),
        connectionError: null,
      };
    }),
}));
