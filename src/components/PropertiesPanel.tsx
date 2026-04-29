import { useEffect, useMemo, useState } from 'react';
import { useModelerStore } from '../store/modelerStore';

export function PropertiesPanel() {
  const diagram = useModelerStore((state) => state.diagram);
  const selected = useModelerStore((state) => state.selected);
  const updateNode = useModelerStore((state) => state.updateNode);
  const updateEdge = useModelerStore((state) => state.updateEdge);

  const selectedNode = useMemo(
    () =>
      selected?.type === 'node'
        ? diagram.nodes.find((node) => node.id === selected.id)
        : undefined,
    [diagram.nodes, selected],
  );
  const selectedEdge = useMemo(
    () =>
      selected?.type === 'edge'
        ? diagram.edges.find((edge) => edge.id === selected.id)
        : undefined,
    [diagram.edges, selected],
  );

  const [label, setLabel] = useState('');
  const [condition, setCondition] = useState('');
  const [owner, setOwner] = useState('');

  useEffect(() => {
    setLabel(selectedNode?.label ?? selectedEdge?.label ?? '');
    setCondition(selectedEdge?.condition ?? '');
    setOwner(selectedNode?.properties.owner ?? '');
  }, [selectedEdge, selectedNode]);

  const commitNode = () => {
    if (!selectedNode) {
      return;
    }

    updateNode(selectedNode.id, {
      label: label.trim() || selectedNode.label,
      properties: { ...selectedNode.properties, owner: owner.trim() },
    });
  };

  const commitEdge = () => {
    if (!selectedEdge) {
      return;
    }

    updateEdge(selectedEdge.id, {
      label: label.trim() || undefined,
      condition: condition.trim() || undefined,
    });
  };

  return (
    <aside className="properties" aria-label="Properties">
      <div className="panel-title">Свойства</div>
      {!selectedNode && !selectedEdge ? (
        <div className="empty-state">Выберите элемент</div>
      ) : null}

      {selectedNode ? (
        <div className="property-stack">
          <label>
            Тип
            <input name="node-kind" value={selectedNode.kind} readOnly />
          </label>
          <label>
            Название
            <input
              name="node-label"
              value={label}
              onChange={(event) => setLabel(event.target.value)}
              onBlur={commitNode}
            />
          </label>
          <label>
            Ответственный
            <input
              name="node-owner"
              value={owner}
              onChange={(event) => setOwner(event.target.value)}
              onBlur={commitNode}
            />
          </label>
        </div>
      ) : null}

      {selectedEdge ? (
        <div className="property-stack">
          <label>
            Тип
            <input name="edge-kind" value="sequenceFlow" readOnly />
          </label>
          <label>
            Метка
            <input
              name="edge-label"
              value={label}
              onChange={(event) => setLabel(event.target.value)}
              onBlur={commitEdge}
            />
          </label>
          <label>
            Условие
            <textarea
              name="edge-condition"
              value={condition}
              onChange={(event) => setCondition(event.target.value)}
              onBlur={commitEdge}
            />
          </label>
        </div>
      ) : null}
    </aside>
  );
}
