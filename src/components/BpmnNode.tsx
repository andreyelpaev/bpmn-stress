import { memo } from 'react';
import { Handle, Position, type Node, type NodeProps } from '@xyflow/react';
import { GitBranch, Plus, Square, X } from 'lucide-react';
import { useModelerStore } from '../store/modelerStore';
import type { BpmnNodeKind } from '../model/types';

export type BpmnNodeData = Record<string, unknown> & {
  kind: BpmnNodeKind;
  label: string;
};

export type BpmnFlowNode = Node<BpmnNodeData, 'bpmnNode'>;

const appendKinds: Array<{ kind: BpmnNodeKind; title: string; icon: React.ReactNode }> = [
  { kind: 'task', title: 'Добавить задачу', icon: <Square size={13} /> },
  { kind: 'exclusiveGateway', title: 'Добавить XOR', icon: <X size={13} /> },
  { kind: 'parallelGateway', title: 'Добавить AND', icon: <Plus size={13} /> },
  { kind: 'endEvent', title: 'Добавить финиш', icon: <GitBranch size={13} /> },
];

function BpmnNodeComponent({ id, data, selected }: NodeProps<BpmnFlowNode>) {
  const appendNode = useModelerStore((state) => state.appendNode);
  const isGateway = data.kind === 'exclusiveGateway' || data.kind === 'parallelGateway';
  const isEvent = data.kind === 'startEvent' || data.kind === 'endEvent';

  return (
    <div
      className={[
        'bpmn-node',
        `bpmn-node--${data.kind}`,
        selected ? 'is-selected' : '',
      ].join(' ')}
    >
      <Handle className="bpmn-handle" type="target" position={Position.Left} />
      <Handle className="bpmn-handle" type="source" position={Position.Right} />
      <Handle className="bpmn-handle" type="target" position={Position.Top} />
      <Handle className="bpmn-handle" type="source" position={Position.Bottom} />

      {isGateway ? <div className="gateway-symbol">{data.kind === 'exclusiveGateway' ? 'X' : '+'}</div> : null}
      {isEvent ? <div className="event-label">{data.label}</div> : <div className="node-label">{data.label}</div>}

      {selected && data.kind !== 'endEvent' ? (
        <div className="context-pad" onPointerDown={(event) => event.stopPropagation()}>
          {appendKinds.map((item) => (
            <button
              key={item.kind}
              type="button"
              title={item.title}
              onClick={(event) => {
                event.stopPropagation();
                appendNode(id, item.kind);
              }}
            >
              {item.icon}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}

export const BpmnNode = memo(BpmnNodeComponent);
