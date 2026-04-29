import { Circle, Diamond, Plus, Square, X } from 'lucide-react';
import type { BpmnNodeKind } from '../model/types';

const paletteItems: Array<{ kind: BpmnNodeKind; label: string; icon: React.ReactNode }> = [
  { kind: 'startEvent', label: 'Старт', icon: <Circle size={18} /> },
  { kind: 'task', label: 'Задача', icon: <Square size={18} /> },
  { kind: 'exclusiveGateway', label: 'XOR', icon: <X size={18} /> },
  { kind: 'parallelGateway', label: 'AND', icon: <Plus size={18} /> },
  { kind: 'endEvent', label: 'Финиш', icon: <Diamond size={18} /> },
];

export function Palette() {
  return (
    <aside className="palette" aria-label="Palette">
      <div className="panel-title">Элементы</div>
      <div className="palette-list">
        {paletteItems.map((item) => (
          <button
            key={item.kind}
            className="palette-item"
            draggable
            type="button"
            onDragStart={(event) => {
              event.dataTransfer.setData('application/x-bpmn-node-kind', item.kind);
              event.dataTransfer.effectAllowed = 'copy';
            }}
          >
            <span>{item.icon}</span>
            {item.label}
          </button>
        ))}
      </div>
    </aside>
  );
}

