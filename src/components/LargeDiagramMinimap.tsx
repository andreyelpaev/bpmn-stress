import { useEffect, useMemo, useRef } from 'react';
import type { Viewport } from '@xyflow/react';
import type { ProcessDiagram } from '../model/types';
import { getNodeSize } from '../model/validation';

type LargeDiagramMinimapProps = {
  diagram: ProcessDiagram;
  viewportBounds: { x: number; y: number; width: number; height: number } | null;
  canvasSize: { width: number; height: number };
  setViewport: (viewport: Viewport, options?: { duration?: number }) => void;
};

const MINIMAP_WIDTH = 220;
const MINIMAP_HEIGHT = 138;
const MINIMAP_PADDING = 10;

export function LargeDiagramMinimap({
  diagram,
  viewportBounds,
  canvasSize,
  setViewport,
}: LargeDiagramMinimapProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const bounds = useMemo(() => {
    if (diagram.nodes.length === 0) {
      return null;
    }

    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;

    for (const node of diagram.nodes) {
      const size = getNodeSize(node.kind);
      minX = Math.min(minX, node.position.x);
      minY = Math.min(minY, node.position.y);
      maxX = Math.max(maxX, node.position.x + size.width);
      maxY = Math.max(maxY, node.position.y + size.height);
    }

    const width = Math.max(1, maxX - minX);
    const height = Math.max(1, maxY - minY);
    const scale = Math.min(
      (MINIMAP_WIDTH - MINIMAP_PADDING * 2) / width,
      (MINIMAP_HEIGHT - MINIMAP_PADDING * 2) / height,
    );

    return { minX, minY, width, height, scale };
  }, [diagram.nodes]);

  const toMapPoint = (x: number, y: number) => {
    if (!bounds) {
      return { x: 0, y: 0 };
    }

    return {
      x: MINIMAP_PADDING + (x - bounds.minX) * bounds.scale,
      y: MINIMAP_PADDING + (y - bounds.minY) * bounds.scale,
    };
  };

  const centerViewportOnPointer = (event: React.PointerEvent<HTMLCanvasElement>) => {
    if (!bounds || canvasSize.width === 0 || canvasSize.height === 0) {
      return;
    }

    const rect = event.currentTarget.getBoundingClientRect();
    const diagramX = (event.clientX - rect.left - MINIMAP_PADDING) / bounds.scale + bounds.minX;
    const diagramY = (event.clientY - rect.top - MINIMAP_PADDING) / bounds.scale + bounds.minY;
    const zoom = viewportBounds ? canvasSize.width / viewportBounds.width : 0.9;

    setViewport(
      {
        x: canvasSize.width / 2 - diagramX * zoom,
        y: canvasSize.height / 2 - diagramY * zoom,
        zoom,
      },
      { duration: 120 },
    );
  };

  useEffect(() => {
    const canvas = canvasRef.current;

    if (!canvas || !bounds) {
      return;
    }

    const context = canvas.getContext('2d');

    if (!context) {
      return;
    }

    const dpr = window.devicePixelRatio || 1;
    canvas.width = MINIMAP_WIDTH * dpr;
    canvas.height = MINIMAP_HEIGHT * dpr;
    context.setTransform(dpr, 0, 0, dpr, 0, 0);
    context.clearRect(0, 0, MINIMAP_WIDTH, MINIMAP_HEIGHT);
    context.fillStyle = '#f8faf7';
    context.fillRect(0, 0, MINIMAP_WIDTH, MINIMAP_HEIGHT);

    const nodeCenters = new Map<string, { x: number; y: number }>();

    for (const node of diagram.nodes) {
      const size = getNodeSize(node.kind);
      const point = toMapPoint(node.position.x + size.width / 2, node.position.y + size.height / 2);
      nodeCenters.set(node.id, point);
    }

    context.strokeStyle = 'rgba(58, 63, 69, 0.18)';
    context.lineWidth = 1;

    for (const edge of diagram.edges) {
      const source = nodeCenters.get(edge.source);
      const target = nodeCenters.get(edge.target);

      if (!source || !target) {
        continue;
      }

      context.beginPath();
      context.moveTo(source.x, source.y);
      context.lineTo(target.x, target.y);
      context.stroke();
    }

    for (const node of diagram.nodes) {
      const size = getNodeSize(node.kind);
      const point = toMapPoint(node.position.x, node.position.y);
      const width = Math.max(2, size.width * bounds.scale);
      const height = Math.max(2, size.height * bounds.scale);

      context.fillStyle =
        node.kind === 'startEvent' ? '#0f766e' : node.kind === 'endEvent' ? '#2f3a35' : '#ffffff';
      context.strokeStyle = '#2f3a35';
      context.lineWidth = 0.8;
      context.fillRect(point.x, point.y, width, height);
      context.strokeRect(point.x, point.y, width, height);
    }

    if (viewportBounds) {
      const topLeft = toMapPoint(viewportBounds.x, viewportBounds.y);
      const viewportWidth = viewportBounds.width * bounds.scale;
      const viewportHeight = viewportBounds.height * bounds.scale;

      context.fillStyle = 'rgba(15, 118, 110, 0.08)';
      context.strokeStyle = '#0f766e';
      context.lineWidth = 1.5;
      context.fillRect(topLeft.x, topLeft.y, viewportWidth, viewportHeight);
      context.strokeRect(topLeft.x, topLeft.y, viewportWidth, viewportHeight);
    }
  }, [bounds, diagram.edges, diagram.nodes, viewportBounds]);

  if (!bounds) {
    return null;
  }

  return (
    <canvas
      ref={canvasRef}
      className="large-minimap"
      style={{ width: MINIMAP_WIDTH, height: MINIMAP_HEIGHT }}
      onPointerDown={(event) => {
        event.currentTarget.setPointerCapture(event.pointerId);
        centerViewportOnPointer(event);
      }}
      onPointerMove={(event) => {
        if (event.buttons === 1) {
          centerViewportOnPointer(event);
        }
      }}
    />
  );
}
