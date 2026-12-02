import type { FieldRecordDto, FieldRecordWriteDto } from '../types';
import { ApiClientService } from './api-client.service';
import { WireMapperService } from './wire-mapper.service';

export class FieldRecordService {
  static list(active: boolean, signal?: AbortSignal): Promise<FieldRecordDto[]> {
    return ApiClientService.request<FieldRecordDto[]>(
      `/fichas-campo/estado/${active}`,
      WireMapperService.decodeFieldRecordList,
      { signal },
    );
  }

  static getById(id: string, signal?: AbortSignal): Promise<FieldRecordDto> {
    return ApiClientService.request<FieldRecordDto>(
      `/fichas-campo/${id}`,
      WireMapperService.decodeFieldRecord,
      { signal },
    );
  }

  static create(data: FieldRecordWriteDto): Promise<FieldRecordDto> {
    const wirePayload = WireMapperService.encodeFieldRecordPayload(data);
    return ApiClientService.request<FieldRecordDto>(
      '/fichas-campo',
      WireMapperService.decodeFieldRecord,
      {
        method: 'POST',
        body: JSON.stringify(wirePayload),
      },
    );
  }

  static update(id: string, data: FieldRecordWriteDto): Promise<FieldRecordDto> {
    const wirePayload = WireMapperService.encodeFieldRecordPayload(data);
    return ApiClientService.request<FieldRecordDto>(
      `/fichas-campo/${id}`,
      WireMapperService.decodeFieldRecord,
      {
        method: 'PUT',
        body: JSON.stringify(wirePayload),
      },
    );
  }

  static remove(id: string): Promise<FieldRecordDto> {
    return ApiClientService.request<FieldRecordDto>(
      `/fichas-campo/${id}/eliminar`,
      WireMapperService.decodeFieldRecord,
      { method: 'PATCH' },
    );
  }

  static restore(id: string): Promise<FieldRecordDto> {
    return ApiClientService.request<FieldRecordDto>(
      `/fichas-campo/${id}/restaurar`,
      WireMapperService.decodeFieldRecord,
      { method: 'PATCH' },
    );
  }
}
