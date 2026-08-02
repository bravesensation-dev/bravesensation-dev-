export interface OfflineQueueItem {
  id: string;
  timestamp: string; // ISO or formatted date
  actionType: 
    | 'REGISTO_PARTO' 
    | 'EDICAO_COBRICAO' 
    | 'NOTA_CLINICA' 
    | 'BAIXA_OBITO' 
    | 'NOVA_MATRIZ' 
    | 'CRIAR_LOTE' 
    | 'EDITAR_LOTE' 
    | 'ELIMINAR_LOTE' 
    | 'MUDAR_LOTE' 
    | 'COBRICAO' 
    | 'BAIXA_MATRIZ' 
    | 'RELATORIO_EMAIL' 
    | 'MOVER_MATERNIDADE';
  description: string;
  entityTag: string; // Brinco ou código do animal
  payload: Record<string, unknown>;
  status: 'Pendente' | 'Sincronizado';
}

const OFFLINE_QUEUE_KEY = 'ovigest_offline_sync_queue_v1';

export function getOfflineQueue(): OfflineQueueItem[] {
  try {
    const raw = localStorage.getItem(OFFLINE_QUEUE_KEY);
    if (!raw) return [];
    return JSON.parse(raw);
  } catch {
    return [];
  }
}

export function saveOfflineQueue(queue: OfflineQueueItem[]): void {
  try {
    localStorage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify(queue));
  } catch (e) {
    console.error("Failed to save offline queue", e);
  }
}

export function addToOfflineQueue(
  actionType: OfflineQueueItem['actionType'],
  description: string,
  entityTag: string,
  payload: Record<string, unknown>
): OfflineQueueItem {
  const queue = getOfflineQueue();
  const newItem: OfflineQueueItem = {
    id: `queue-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
    timestamp: new Date().toLocaleString('pt-PT'),
    actionType,
    description,
    entityTag,
    payload,
    status: 'Pendente',
  };

  const updated = [newItem, ...queue];
  saveOfflineQueue(updated);
  return newItem;
}

export function clearPendingQueue(): void {
  const queue = getOfflineQueue();
  const updated = queue.map(item => ({ ...item, status: 'Sincronizado' as const }));
  saveOfflineQueue(updated);
}

export function removeQueueItem(id: string): void {
  const queue = getOfflineQueue();
  const updated = queue.filter(item => item.id !== id);
  saveOfflineQueue(updated);
}
