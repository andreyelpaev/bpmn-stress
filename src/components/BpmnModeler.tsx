import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  applyNodeChanges,
  Background,
  BackgroundVariant,
  ConnectionMode,
  MarkerType,
  MiniMap,
  ReactFlow,
  ReactFlowProvider,
  type Connection,
  type Node,
  type NodeChange,
  useReactFlow,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { BpmnNode, type BpmnFlowNode } from './BpmnNode';
import { LargeDiagramMinimap } from './LargeDiagramMinimap';
import { Palette } from './Palette';
import { PropertiesPanel } from './PropertiesPanel';
import { SequenceFlowEdge, type SequenceFlowReactEdge } from './SequenceFlowEdge';
import { Toolbar } from './Toolbar';
import { useModelerStore } from '../store/modelerStore';
import { filterVisibleDiagram, LARGE_DIAGRAM_THRESHOLD } from '../model/viewport';
import type { BpmnNodeKind, ProcessDiagram } from '../model/types';

export type BpmnModelerProps = {
  initialDiagram?: ProcessDiagram;
  readOnly?: boolean;
  onChange?: (diagram: ProcessDiagram) => void;
};

const nodeTypes = {
  bpmnNode: BpmnNode,
};

const edgeTypes = {
  sequenceFlow: SequenceFlowEdge,
};

function FlowCanvas({ initialDiagram, readOnly = false, onChange }: BpmnModelerProps) {
  const { screenToFlowPosition, setViewport } = useReactFlow();
  const canvasRef = useRef<HTMLElement | null>(null);
  const dragStartRef = useRef<{ id: string; position: { x: number; y: number } } | null>(null);
  const [canvasSize, setCanvasSize] = useState({ width: 0, height: 0 });
  const [viewportBounds, setViewportBounds] = useState<{
    x: number;
    y: number;
    width: number;
    height: number;
  } | null>(null);
  const diagram = useModelerStore((state) => state.diagram);
  const selected = useModelerStore((state) => state.selected);
  const connectionError = useModelerStore((state) => state.connectionError);
  const addNode = useModelerStore((state) => state.addNode);
  const connect = useModelerStore((state) => state.connect);
  const commitNodeMove = useModelerStore((state) => state.commitNodeMove);
  const setSelected = useModelerStore((state) => state.setSelected);
  const deleteSelection = useModelerStore((state) => state.deleteSelection);
  const loadDiagram = useModelerStore((state) => state.loadDiagram);
  const isLargeDiagram = diagram.nodes.length > LARGE_DIAGRAM_THRESHOLD;

  const { visibleNodes, visibleEdges } = useMemo(
    () => filterVisibleDiagram(diagram.nodes, diagram.edges, viewportBounds),
    [diagram.edges, diagram.nodes, viewportBounds],
  );

  const updateViewportBounds = useCallback(
    (viewport: { x: number; y: number; zoom: number }) => {
      if (!isLargeDiagram || canvasSize.width === 0 || canvasSize.height === 0) {
        setViewportBounds(null);
        return;
      }

      setViewportBounds({
        x: -viewport.x / viewport.zoom,
        y: -viewport.y / viewport.zoom,
        width: canvasSize.width / viewport.zoom,
        height: canvasSize.height / viewport.zoom,
      });
    },
    [canvasSize.height, canvasSize.width, isLargeDiagram],
  );

  useEffect(() => {
    const element = canvasRef.current;

    if (!element) {
      return;
    }

    const updateCanvasSize = () => {
      setCanvasSize({ width: element.clientWidth, height: element.clientHeight });
    };

    updateCanvasSize();
    const resizeObserver = new ResizeObserver(updateCanvasSize);
    resizeObserver.observe(element);

    return () => resizeObserver.disconnect();
  }, []);

  useEffect(() => {
    if (!initialDiagram) {
      return;
    }

    loadDiagram(initialDiagram);
  }, [initialDiagram, loadDiagram]);

  useEffect(() => {
    onChange?.(diagram);
  }, [diagram, onChange]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const isEditing = target?.tagName === 'INPUT' || target?.tagName === 'TEXTAREA';

      if (readOnly || isEditing) {
        return;
      }

      if (event.key === 'Delete' || event.key === 'Backspace') {
        deleteSelection();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [deleteSelection, readOnly]);

  const computedNodes = useMemo<BpmnFlowNode[]>(
    () =>
      visibleNodes.map((node) => ({
        id: node.id,
        type: 'bpmnNode',
        position: node.position,
        data: { kind: node.kind, label: node.label },
        selected: selected?.type === 'node' && selected.id === node.id,
        draggable: !readOnly,
      })),
    [readOnly, selected, visibleNodes],
  );

  const computedEdges = useMemo<SequenceFlowReactEdge[]>(
    () =>
      visibleEdges.map((edge) => ({
        id: edge.id,
        source: edge.source,
        target: edge.target,
        type: 'sequenceFlow',
        markerEnd: {
          type: MarkerType.ArrowClosed,
          width: 18,
          height: 18,
          color: selected?.type === 'edge' && selected.id === edge.id ? '#0f766e' : '#3a3f45',
        },
        data: { label: edge.label },
        selected: selected?.type === 'edge' && selected.id === edge.id,
      })),
    [selected, visibleEdges],
  );
  const [flowNodes, setFlowNodes] = useState<BpmnFlowNode[]>(computedNodes);
  const [flowEdges, setFlowEdges] = useState<SequenceFlowReactEdge[]>(computedEdges);

  useEffect(() => {
    setFlowNodes(computedNodes);
  }, [computedNodes]);

  useEffect(() => {
    setFlowEdges(computedEdges);
  }, [computedEdges]);

  const handleNodesChange = useCallback(
    (changes: NodeChange<BpmnFlowNode>[]) => {
      if (!readOnly) {
        setFlowNodes((currentNodes) => applyNodeChanges(changes, currentNodes) as BpmnFlowNode[]);
      }
    },
    [readOnly],
  );

  const handleDrop = useCallback(
    (event: React.DragEvent) => {
      event.preventDefault();

      if (readOnly) {
        return;
      }

      const kind = event.dataTransfer.getData('application/x-bpmn-node-kind') as BpmnNodeKind;

      if (!kind) {
        return;
      }

      addNode(kind, screenToFlowPosition({ x: event.clientX, y: event.clientY }));
    },
    [addNode, readOnly, screenToFlowPosition],
  );

  const handleConnect = useCallback(
    (connection: Connection) => {
      if (!readOnly) {
        connect(connection.source, connection.target);
      }
    },
    [connect, readOnly],
  );

  return (
    <main className="modeler-shell">
      <Palette />
      <section ref={canvasRef} className="canvas-shell">
        <Toolbar />
        {connectionError ? <div className="connection-error">{connectionError}</div> : null}
        <ReactFlow
          nodes={flowNodes}
          edges={flowEdges}
          nodeTypes={nodeTypes}
          edgeTypes={edgeTypes}
          onDrop={handleDrop}
          onDragOver={(event) => {
            event.preventDefault();
            event.dataTransfer.dropEffect = 'copy';
          }}
          onConnect={handleConnect}
          onNodesChange={handleNodesChange}
          onNodeDragStart={(_, node) => {
            dragStartRef.current = { id: node.id, position: { ...node.position } };
          }}
          onNodeDragStop={(_, node) => {
            const start = dragStartRef.current;
            dragStartRef.current = null;

            if (start?.id === node.id) {
              commitNodeMove(node.id, start.position, node.position);
            }
          }}
          onNodeClick={(_, node) => setSelected({ type: 'node', id: node.id })}
          onEdgeClick={(_, edge) => setSelected({ type: 'edge', id: edge.id })}
          onPaneClick={() => setSelected(null)}
          onInit={(instance) => updateViewportBounds(instance.getViewport())}
          onMoveEnd={(_, viewport) => updateViewportBounds(viewport)}
          connectionMode={ConnectionMode.Loose}
          fitView
          proOptions={{ hideAttribution: true }}
          nodesDraggable={!readOnly}
          nodesConnectable={!readOnly}
          elementsSelectable={!readOnly}
          onlyRenderVisibleElements={isLargeDiagram}
        >
          <Background color="#ccd4d1" gap={22} size={1.2} variant={BackgroundVariant.Dots} />
          {!isLargeDiagram ? <MiniMap pannable zoomable nodeStrokeWidth={4} /> : null}
        </ReactFlow>
        {isLargeDiagram ? (
          <LargeDiagramMinimap
            diagram={diagram}
            viewportBounds={viewportBounds}
            canvasSize={canvasSize}
            setViewport={setViewport}
          />
        ) : null}
      </section>
      <PropertiesPanel />
    </main>
  );
}

export function BpmnModeler(props: BpmnModelerProps) {
  return (
    <ReactFlowProvider>
      <FlowCanvas {...props} />
    </ReactFlowProvider>
  );
}
