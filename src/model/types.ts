export type BpmnNodeKind =
  | 'startEvent'
  | 'endEvent'
  | 'task'
  | 'exclusiveGateway'
  | 'parallelGateway';

export type ElementId = string;

export type Point = {
  x: number;
  y: number;
};

export type BpmnNode = {
  id: ElementId;
  kind: BpmnNodeKind;
  label: string;
  position: Point;
  properties: Record<string, string>;
};

export type SequenceFlow = {
  id: ElementId;
  source: ElementId;
  target: ElementId;
  label?: string;
  condition?: string;
};

export type ProcessDiagram = {
  nodes: BpmnNode[];
  edges: SequenceFlow[];
};

export type SelectedElement =
  | { type: 'node'; id: ElementId }
  | { type: 'edge'; id: ElementId }
  | null;

