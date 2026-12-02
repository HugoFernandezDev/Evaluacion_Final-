import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Calendar,
  Camera,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  FlaskConical,
  Image as ImageIcon,
  RefreshCw,
  Search,
  Sprout,
  Trash2,
  Upload,
} from 'lucide-react';
import { FeedbackBanner } from '../../../shared/components/FeedbackBanner';
import { Modal } from '../../../shared/components/Modal';
import { normalizeRole, USER_ROLES } from '../../../shared/constants/roles';
import { useSession } from '../../../shared/hooks/useSession';
import { invalidateData } from '../../../shared/utils/dataInvalidation';
import { formatDate } from '../../../shared/utils/formatters';
import { activityService } from '../../activities/services/activityService';
import type { CropActivity } from '../../activities/types/activity.types';
import {
  loadAllTaskEvidence,
  saveTaskPhotoEvidence,
  type TaskPhotoEvidence,
} from '../utils/taskEvidenceStorage';

type TaskFilter = 'pending' | 'completed' | 'all';

function readImageAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('No se pudo leer la imagen seleccionada.'));
      }
    };
    reader.onerror = () => reject(new Error('No se pudo procesar la fotografía seleccionada.'));
    reader.readAsDataURL(file);
  });
}

export const MyTasksPage: React.FC = () => {
  const { user } = useSession();
  const userId = user?.id ?? '';
  const normalizedRole = normalizeRole(user?.role);
  const isOperatorUser = normalizedRole === USER_ROLES.OPERATOR;

  const [tasks, setTasks] = useState<CropActivity[]>([]);
  const [evidenceMap, setEvidenceMap] = useState<Record<number, TaskPhotoEvidence>>({});
  const [loading, setLoading] = useState(Boolean(userId));
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState(0);
  const [notice, setNotice] = useState<{ tone: 'success' | 'error'; message: string } | null>(null);
  const [filter, setFilter] = useState<TaskFilter>('pending');
  const [searchTerm, setSearchTerm] = useState('');

  // Modal de confirmación obligatoria con foto de evidencia
  const [completingTask, setCompletingTask] = useState<CropActivity | null>(null);
  const [draftPhoto, setDraftPhoto] = useState<{ dataUrl: string; fileName: string } | null>(null);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const triggerReload = useCallback(() => {
    setLoading(true);
    setLoadError(null);
    setReloadTick((prev) => prev + 1);
  }, []);

  useEffect(() => {
    if (!userId) return;
    const controller = new AbortController();
    const { signal } = controller;

    (async () => {
      try {
        let items = await activityService.listByOperator(userId, signal);
        // Si un ADMIN/SUPERVISOR abre esta vista para supervisar y no tiene labores propias, muestra las activas
        if (items.length === 0 && !isOperatorUser) {
          const allActivities = await activityService.list(signal);
          items = allActivities.filter((item) => item.active);
        }
        if (signal.aborted) return;
        setTasks(items);
        setEvidenceMap(loadAllTaskEvidence(items.map((item) => item.id)));
        setLoadError(null);
      } catch (error: unknown) {
        if (signal.aborted) return;
        setLoadError(
          error instanceof Error ? error.message : 'No se pudieron cargar sus labores asignadas.',
        );
      } finally {
        if (!signal.aborted) {
          setLoading(false);
        }
      }
    })();

    return () => controller.abort();
  }, [userId, isOperatorUser, reloadTick]);

  const counts = useMemo(() => {
    const completed = tasks.filter((item) => item.completed).length;
    return {
      all: tasks.length,
      pending: tasks.length - completed,
      completed,
    };
  }, [tasks]);

  const filteredTasks = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();
    return tasks.filter((task) => {
      if (filter === 'pending' && task.completed) return false;
      if (filter === 'completed' && !task.completed) return false;
      if (!query) return true;
      return (
        task.activityType.toLowerCase().includes(query) ||
        (task.cropName ?? '').toLowerCase().includes(query) ||
        (task.description ?? '').toLowerCase().includes(query) ||
        String(task.id).includes(query)
      );
    });
  }, [tasks, filter, searchTerm]);

  const openCompleteModal = (task: CropActivity) => {
    setCompletingTask(task);
    setDraftPhoto(null);
    setPhotoError(null);
  };

  const closeCompleteModal = () => {
    if (submitting) return;
    setCompletingTask(null);
    setDraftPhoto(null);
    setPhotoError(null);
  };

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setPhotoError('Solo se permiten archivos de imagen (JPG, PNG, WEBP).');
      return;
    }
    try {
      const dataUrl = await readImageAsDataUrl(file);
      setDraftPhoto({ dataUrl, fileName: file.name });
      setPhotoError(null);
    } catch (err: unknown) {
      setPhotoError(err instanceof Error ? err.message : 'No se pudo cargar la fotografía.');
    } finally {
      event.target.value = '';
    }
  };

  const handleConfirmComplete = async () => {
    if (!completingTask) return;
    if (!draftPhoto) {
      setPhotoError('Debe adjuntar obligatoriamente una foto de evidencia antes de completar la labor.');
      return;
    }

    setSubmitting(true);
    setPhotoError(null);
    try {
      await activityService.complete(completingTask.id);
      const author = user ? `${user.firstName} ${user.lastName}`.trim() || user.email : 'Operario';
      const evidence: TaskPhotoEvidence = {
        dataUrl: draftPhoto.dataUrl,
        fileName: draftPhoto.fileName,
        capturedAt: new Date().toLocaleString('es-PE'),
        author,
      };
      saveTaskPhotoEvidence(completingTask.id, evidence);
      setEvidenceMap((prev) => ({ ...prev, [completingTask.id]: evidence }));
      invalidateData('activities');
      setNotice({
        tone: 'success',
        message: `Actividad "${completingTask.activityType}" marcada como realizada con foto de evidencia e inventario actualizado.`,
      });
      setCompletingTask(null);
      setDraftPhoto(null);
      triggerReload();
    } catch (err: unknown) {
      setPhotoError(
        err instanceof Error ? err.message : 'No se pudo finalizar la actividad en el servidor.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="content-page">
      <div className="page-header">
        <div className="page-title-group">
          <h1>
            <ClipboardCheck size={28} color="var(--emerald-400)" />
            Mis Labores Asignadas
            <span className="author-chip">
              {isOperatorUser ? 'Operario de Campo' : 'Seguimiento Operativo'}
            </span>
          </h1>
          <p className="page-subtitle">
            Revisa tus actividades asignadas y márcalas como realizadas adjuntando tu foto de evidencia obligatoria.
          </p>
        </div>

        <button
          type="button"
          className="btn btn-secondary"
          onClick={triggerReload}
          disabled={loading}
        >
          <RefreshCw size={16} />
          <span>Actualizar</span>
        </button>
      </div>

      {loadError && (
        <FeedbackBanner tone="error" message={loadError} onRetry={triggerReload} />
      )}
      {notice && (
        <FeedbackBanner
          tone={notice.tone}
          message={notice.message}
          onDismiss={() => setNotice(null)}
        />
      )}

      <div className="kpi-grid" style={{ marginBottom: 20 }}>
        <div className="kpi-card-enterprise">
          <div className="kpi-icon-wrapper" style={{ background: '#fef3c7', color: '#d97706' }}>
            <Clock size={22} />
          </div>
          <div className="kpi-content">
            <span className="kpi-sub">Pendientes por Realizar</span>
            <h3 className="kpi-number">{counts.pending}</h3>
          </div>
        </div>
        <div className="kpi-card-enterprise">
          <div className="kpi-icon-wrapper" style={{ background: '#dcfce7', color: '#16a34a' }}>
            <CheckCircle2 size={22} />
          </div>
          <div className="kpi-content">
            <span className="kpi-sub">Actividades Realizadas</span>
            <h3 className="kpi-number">{counts.completed}</h3>
          </div>
        </div>
        <div className="kpi-card-enterprise">
          <div className="kpi-icon-wrapper" style={{ background: '#e0f2fe', color: '#0284c7' }}>
            <ClipboardCheck size={22} />
          </div>
          <div className="kpi-content">
            <span className="kpi-sub">Total Asignadas</span>
            <h3 className="kpi-number">{counts.all}</h3>
          </div>
        </div>
      </div>

      <div className="filter-bar">
        <div className="search-input-wrapper">
          <Search size={18} className="search-icon" />
          <input
            type="text"
            className="search-input"
            placeholder="Buscar por actividad, cultivo o descripción..."
            value={searchTerm}
            onChange={(event) => setSearchTerm(event.target.value)}
            aria-label="Buscar labores asignadas"
          />
        </div>

        <div className="filter-actions" style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {(
            [
              { key: 'pending', label: `Pendientes (${counts.pending})` },
              { key: 'completed', label: `Realizadas (${counts.completed})` },
              { key: 'all', label: `Todas (${counts.all})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.key}
              type="button"
              className={`btn ${filter === tab.key ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setFilter(tab.key)}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {loading && tasks.length === 0 ? (
        <div style={{ padding: 48, textAlign: 'center', color: 'var(--text-dim)' }}>
          Cargando tus labores asignadas...
        </div>
      ) : filteredTasks.length === 0 ? (
        <div
          className="card"
          style={{
            padding: 40,
            textAlign: 'center',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 10,
          }}
        >
          <CheckCircle2 size={42} color="#16a34a" />
          <h3 style={{ margin: 0, color: '#0f172a' }}>Sin labores en esta vista</h3>
          <p style={{ margin: 0, color: '#64748b', maxWidth: 420 }}>
            {filter === 'pending'
              ? '¡Excelente! No tienes actividades pendientes por realizar en este momento.'
              : 'No se encontraron actividades que coincidan con el filtro seleccionado.'}
          </p>
        </div>
      ) : (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(360px, 1fr))',
            gap: 18,
          }}
        >
          {filteredTasks.map((task) => {
            const evidence = evidenceMap[task.id];
            return (
              <div
                key={task.id}
                className="card"
                style={{
                  padding: 20,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 14,
                  borderLeft: `4px solid ${task.completed ? '#16a34a' : '#d97706'}`,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
                  <div>
                    <span
                      style={{
                        fontSize: '0.75rem',
                        fontWeight: 700,
                        color: '#64748b',
                        fontFamily: 'var(--font-mono)',
                      }}
                    >
                      LABOR #{task.id}
                    </span>
                    <h3 style={{ margin: '2px 0 4px', fontSize: '1.08rem', color: '#0f172a' }}>
                      {task.activityType}
                    </h3>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.88rem', color: '#334155' }}>
                      <Sprout size={15} color="#16a34a" />
                      <strong>{task.cropName ?? `Cultivo #${task.cropId}`}</strong>
                    </div>
                  </div>
                  <span className={`badge ${task.completed ? 'badge-success' : 'badge-warning'}`}>
                    {task.completed ? 'Realizada' : 'Pendiente'}
                  </span>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.84rem', color: '#64748b' }}>
                  <Calendar size={14} />
                  <span>Fecha: {task.activityDate ? formatDate(task.activityDate) : 'Programada'}</span>
                </div>

                {task.description && (
                  <p
                    style={{
                      margin: 0,
                      padding: 10,
                      borderRadius: 8,
                      background: '#f8fafc',
                      border: '1px solid #e2e8f0',
                      fontSize: '0.88rem',
                      color: '#334155',
                    }}
                  >
                    {task.description}
                  </p>
                )}

                {task.details.length > 0 && (
                  <div
                    style={{
                      padding: 10,
                      borderRadius: 8,
                      background: '#f0fdf4',
                      border: '1px solid #bbf7d0',
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 6,
                        fontSize: '0.78rem',
                        fontWeight: 700,
                        color: '#166534',
                        marginBottom: 6,
                      }}
                    >
                      <FlaskConical size={14} />
                      <span>INSUMOS ASIGNADOS ({task.details.length})</span>
                    </div>
                    <ul style={{ margin: 0, paddingLeft: 18, fontSize: '0.84rem', color: '#14532d' }}>
                      {task.details.map((detail) => (
                        <li key={detail.id}>
                          {detail.supplyName ?? detail.supplyId} — <strong>{detail.quantity}</strong> und.
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {task.completed ? (
                  <div style={{ marginTop: 'auto', display: 'flex', flexDirection: 'column', gap: 10 }}>
                    {evidence && (
                      <div
                        style={{
                          borderRadius: 10,
                          overflow: 'hidden',
                          border: '1px solid #bbf7d0',
                          background: '#f8fafc',
                        }}
                      >
                        <img
                          src={evidence.dataUrl}
                          alt={`Evidencia de ${task.activityType}`}
                          style={{ width: '100%', height: 150, objectFit: 'cover', display: 'block' }}
                        />
                        <div style={{ padding: '8px 10px', fontSize: '0.78rem', color: '#334155' }}>
                          <strong>Evidencia registrada</strong> · {evidence.capturedAt}
                        </div>
                      </div>
                    )}
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: 8,
                        padding: '10px 12px',
                        borderRadius: 8,
                        background: '#dcfce7',
                        color: '#166534',
                        fontWeight: 700,
                        fontSize: '0.88rem',
                      }}
                    >
                      <CheckCircle2 size={17} />
                      <span>Actividad realizada · Insumos descargados</span>
                    </div>
                  </div>
                ) : (
                  <div style={{ marginTop: 'auto', paddingTop: 6 }}>
                    <button
                      type="button"
                      className="btn btn-primary"
                      style={{ width: '100%', justifyContent: 'center' }}
                      onClick={() => openCompleteModal(task)}
                    >
                      <Camera size={17} />
                      <span>Actividad realizada (con foto de evidencia)</span>
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <Modal
        isOpen={Boolean(completingTask)}
        onClose={closeCompleteModal}
        title="Confirmar Actividad Realizada"
        maxWidth={560}
        footer={
          <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', width: '100%' }}>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={closeCompleteModal}
              disabled={submitting}
            >
              Cancelar
            </button>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => void handleConfirmComplete()}
              disabled={!draftPhoto || submitting}
              title={
                !draftPhoto
                  ? 'Adjunta una foto de evidencia para habilitar este botón'
                  : 'Confirmar y marcar como realizada'
              }
            >
              <CheckCircle2 size={17} />
              <span>{submitting ? 'Registrando...' : 'Confirmar Actividad Realizada'}</span>
            </button>
          </div>
        }
      >
        {completingTask && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div
              style={{
                padding: 12,
                borderRadius: 10,
                background: '#f8fafc',
                border: '1px solid #e2e8f0',
              }}
            >
              <div style={{ fontWeight: 700, color: '#0f172a', marginBottom: 4 }}>
                {completingTask.activityType} — {completingTask.cropName ?? `Cultivo #${completingTask.cropId}`}
              </div>
              <div style={{ fontSize: '0.84rem', color: '#475569' }}>
                Al confirmar, la labor pasará a estado <strong>Realizada</strong> y se descontarán
                automáticamente los insumos utilizados del almacén.
              </div>
            </div>

            <div
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: 10,
                padding: 12,
                borderRadius: 10,
                background: draftPhoto ? '#f0fdf4' : '#fffbeb',
                border: `1px solid ${draftPhoto ? '#86efac' : '#fcd34d'}`,
                color: draftPhoto ? '#166534' : '#92400e',
                fontSize: '0.86rem',
              }}
            >
              {draftPhoto ? <CheckCircle2 size={18} /> : <AlertCircle size={18} />}
              <span>
                {draftPhoto
                  ? 'Foto de evidencia adjuntada correctamente. Ya puedes confirmar la actividad realizada.'
                  : 'Foto de evidencia obligatoria: no podrás marcar esta actividad como realizada hasta adjuntar una fotografía del trabajo ejecutado.'}
              </span>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              onChange={(event) => void handleFileChange(event)}
              style={{ display: 'none' }}
            />

            {draftPhoto ? (
              <div
                style={{
                  borderRadius: 12,
                  overflow: 'hidden',
                  border: '1px solid #cbd5e1',
                  background: '#f8fafc',
                }}
              >
                <img
                  src={draftPhoto.dataUrl}
                  alt="Vista previa de evidencia"
                  style={{ width: '100%', maxHeight: 260, objectFit: 'cover', display: 'block' }}
                />
                <div
                  style={{
                    padding: '10px 12px',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 10,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.84rem', color: '#334155' }}>
                    <ImageIcon size={15} color="#16a34a" />
                    <span>{draftPhoto.fileName}</span>
                  </div>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <button
                      type="button"
                      className="btn btn-secondary"
                      onClick={() => fileInputRef.current?.click()}
                      disabled={submitting}
                    >
                      Cambiar foto
                    </button>
                    <button
                      type="button"
                      className="btn btn-secondary"
                      onClick={() => setDraftPhoto(null)}
                      disabled={submitting}
                      aria-label="Quitar fotografía"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                style={{
                  padding: '28px 16px',
                  borderRadius: 12,
                  border: '2px dashed #94a3b8',
                  background: '#f8fafc',
                  cursor: 'pointer',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: 8,
                  color: '#334155',
                }}
              >
                <Upload size={28} color="#16a34a" />
                <strong style={{ fontSize: '0.95rem' }}>Subir o tomar foto de evidencia</strong>
                <span style={{ fontSize: '0.82rem', color: '#64748b' }}>
                  Formatos JPG, PNG o WEBP · Obligatorio para finalizar la labor
                </span>
              </button>
            )}

            {photoError && (
              <div
                role="alert"
                style={{
                  padding: '10px 12px',
                  borderRadius: 8,
                  background: '#fef2f2',
                  border: '1px solid #fecaca',
                  color: '#b91c1c',
                  fontSize: '0.86rem',
                }}
              >
                {photoError}
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
};
