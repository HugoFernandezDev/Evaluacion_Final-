import type { OperatorTaskDto } from '../types';
import { ApiClientService } from './api-client.service';
import { WireMapperService } from './wire-mapper.service';

export class OperatorTaskService {
  static listAssignedTasks(userId?: string, signal?: AbortSignal): Promise<OperatorTaskDto[]> {
    const endpoint = userId
      ? `/actividades-cultivos/operario/${userId}`
      : '/actividades-cultivos/estado/true';
    return ApiClientService.request<OperatorTaskDto[]>(
      endpoint,
      WireMapperService.decodeOperatorTaskList,
      { signal },
    );
  }

  static completeTask(activityId: string | number): Promise<OperatorTaskDto> {
    return ApiClientService.request<OperatorTaskDto>(
      `/actividades-cultivos/${activityId}/finalizar`,
      WireMapperService.decodeOperatorTask,
      { method: 'PATCH' },
    );
  }
}
