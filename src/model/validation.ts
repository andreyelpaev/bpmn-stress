import type { BpmnNode, ProcessDiagram } from './types';

export type ConnectionValidation =
  | { valid: true }
  | { valid: false; reason: string };

export function validateConnection(
  diagram: ProcessDiagram,
  sourceId: string | null | undefined,
  targetId: string | null | undefined,
): ConnectionValidation {
  if (!sourceId || !targetId) {
    return { valid: false, reason: 'Укажите источник и цель' };
  }

  if (sourceId === targetId) {
    return { valid: false, reason: 'Нельзя соединить элемент с самим собой' };
  }

  const source = diagram.nodes.find((node) => node.id === sourceId);
  const target = diagram.nodes.find((node) => node.id === targetId);

  if (!source || !target) {
    return { valid: false, reason: 'Элемент не найден' };
  }

  if (source.kind === 'endEvent') {
    return { valid: false, reason: 'Финишное событие не может быть источником' };
  }

  if (target.kind === 'startEvent') {
    return { valid: false, reason: 'Стартовое событие не может быть целью' };
  }

  const duplicate = diagram.edges.some(
    (edge) => edge.source === sourceId && edge.target === targetId,
  );

  if (duplicate) {
    return { valid: false, reason: 'Такой поток уже существует' };
  }

  return { valid: true };
}

export function getNodeSize(kind: BpmnNode['kind']) {
  if (kind === 'task') {
    return { width: 150, height: 76 };
  }

  if (kind.endsWith('Gateway')) {
    return { width: 78, height: 78 };
  }

  return { width: 58, height: 58 };
}

