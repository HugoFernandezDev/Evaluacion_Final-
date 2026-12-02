export interface TaskPhotoEvidence {
  dataUrl: string;
  fileName: string;
  capturedAt: string;
  author: string;
}

const STORAGE_PREFIX = 'agropacayales_task_evidence:';

export function getTaskPhotoEvidence(activityId: number): TaskPhotoEvidence | null {
  if (typeof localStorage === 'undefined') return null;
  try {
    const raw = localStorage.getItem(`${STORAGE_PREFIX}${activityId}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<TaskPhotoEvidence>;
    if (typeof parsed.dataUrl === 'string' && parsed.dataUrl.length > 0) {
      return {
        dataUrl: parsed.dataUrl,
        fileName: parsed.fileName ?? 'evidencia.jpg',
        capturedAt: parsed.capturedAt ?? '',
        author: parsed.author ?? 'Operario',
      };
    }
    return null;
  } catch {
    return null;
  }
}

export function saveTaskPhotoEvidence(activityId: number, evidence: TaskPhotoEvidence): void {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(`${STORAGE_PREFIX}${activityId}`, JSON.stringify(evidence));
  } catch {
    // Ignore storage quota errors in restricted browser modes
  }
}

export function loadAllTaskEvidence(activityIds: readonly number[]): Record<number, TaskPhotoEvidence> {
  const map: Record<number, TaskPhotoEvidence> = {};
  for (const id of activityIds) {
    const found = getTaskPhotoEvidence(id);
    if (found) {
      map[id] = found;
    }
  }
  return map;
}
