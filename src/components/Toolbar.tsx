import { Gauge, Maximize2, Redo2, Trash2, Undo2 } from 'lucide-react';
import { useReactFlow } from '@xyflow/react';
import { useModelerStore } from '../store/modelerStore';

export function Toolbar() {
  const { fitView, setViewport } = useReactFlow();
  const canUndo = useModelerStore((state) => state.past.length > 0);
  const canRedo = useModelerStore((state) => state.future.length > 0);
  const selected = useModelerStore((state) => state.selected);
  const undo = useModelerStore((state) => state.undo);
  const redo = useModelerStore((state) => state.redo);
  const deleteSelection = useModelerStore((state) => state.deleteSelection);
  const loadStressDiagram = useModelerStore((state) => state.loadStressDiagram);

  return (
    <div className="toolbar" aria-label="Toolbar">
      <button type="button" title="Undo" disabled={!canUndo} onClick={undo}>
        <Undo2 size={17} />
      </button>
      <button type="button" title="Redo" disabled={!canRedo} onClick={redo}>
        <Redo2 size={17} />
      </button>
      <button type="button" title="Удалить" disabled={!selected} onClick={deleteSelection}>
        <Trash2 size={17} />
      </button>
      <button type="button" title="Показать все" onClick={() => fitView({ padding: 0.2, duration: 300 })}>
        <Maximize2 size={17} />
      </button>
      <button
        type="button"
        title="Создать 5000 элементов"
        onClick={() => {
          loadStressDiagram(5000);
          requestAnimationFrame(() => setViewport({ x: 260, y: 110, zoom: 0.9 }, { duration: 120 }));
        }}
      >
        <Gauge size={17} />
      </button>
    </div>
  );
}
