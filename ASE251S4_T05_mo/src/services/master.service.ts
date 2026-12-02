import { Platform } from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import type {
  ImportSummaryDto,
  MasterEntityDto,
  MasterModuleConfig,
  MasterWriteDto,
  ReactNativeFilePart,
} from '../types';
import { ApiClientService } from './api-client.service';
import { WireMapperService } from './wire-mapper.service';

export class MasterService {
  static list(
    moduleConfig: MasterModuleConfig,
    active: boolean,
    signal?: AbortSignal,
  ): Promise<MasterEntityDto[]> {
    return ApiClientService.request<MasterEntityDto[]>(
      `${moduleConfig.endpoint}/estado/${active}`,
      (raw) => WireMapperService.decodeMasterList(moduleConfig.key, raw),
      { signal },
    );
  }

  static getById(
    moduleConfig: MasterModuleConfig,
    id: string,
    signal?: AbortSignal,
  ): Promise<MasterEntityDto> {
    return ApiClientService.request<MasterEntityDto>(
      `${moduleConfig.endpoint}/${id}`,
      (raw) => WireMapperService.decodeMaster(moduleConfig.key, raw),
      { signal },
    );
  }

  static create(
    moduleConfig: MasterModuleConfig,
    data: MasterWriteDto,
  ): Promise<MasterEntityDto> {
    const wirePayload = WireMapperService.encodeMasterPayload(moduleConfig.key, data);
    return ApiClientService.request<MasterEntityDto>(
      moduleConfig.endpoint,
      (raw) => WireMapperService.decodeMaster(moduleConfig.key, raw),
      {
        method: 'POST',
        body: JSON.stringify(wirePayload),
      },
    );
  }

  static update(
    moduleConfig: MasterModuleConfig,
    id: string,
    data: MasterWriteDto,
  ): Promise<MasterEntityDto> {
    const wirePayload = WireMapperService.encodeMasterPayload(moduleConfig.key, data);
    return ApiClientService.request<MasterEntityDto>(
      `${moduleConfig.endpoint}/${id}`,
      (raw) => WireMapperService.decodeMaster(moduleConfig.key, raw),
      {
        method: 'PUT',
        body: JSON.stringify(wirePayload),
      },
    );
  }

  static remove(moduleConfig: MasterModuleConfig, id: string): Promise<MasterEntityDto> {
    return ApiClientService.request<MasterEntityDto>(
      `${moduleConfig.endpoint}/${id}/eliminar`,
      (raw) => WireMapperService.decodeMaster(moduleConfig.key, raw),
      { method: 'PATCH' },
    );
  }

  static restore(moduleConfig: MasterModuleConfig, id: string): Promise<MasterEntityDto> {
    return ApiClientService.request<MasterEntityDto>(
      `${moduleConfig.endpoint}/${id}/restaurar`,
      (raw) => WireMapperService.decodeMaster(moduleConfig.key, raw),
      { method: 'PATCH' },
    );
  }

  /** Opens the system file picker and uploads a CSV or Excel file to /importar/{csv|excel}. */
  static async importFile(moduleConfig: MasterModuleConfig): Promise<ImportSummaryDto | null> {
    const pickerResult = await DocumentPicker.getDocumentAsync({
      type: [
        'text/csv',
        'text/comma-separated-values',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'application/vnd.ms-excel',
      ],
      copyToCacheDirectory: true,
    });

    if (pickerResult.canceled || pickerResult.assets.length === 0) {
      return null;
    }

    const pickedFile = pickerResult.assets[0];
    const fileFormat = pickedFile.name.toLowerCase().endsWith('.csv') ? 'csv' : 'excel';
    const formData = new FormData();

    if (Platform.OS === 'web' && pickedFile.file) {
      formData.append('file', pickedFile.file, pickedFile.name);
    } else {
      const nativeFile: ReactNativeFilePart = {
        uri: pickedFile.uri,
        name: pickedFile.name,
        type: pickedFile.mimeType ?? 'application/octet-stream',
      };
      formData.append('file', nativeFile as unknown as Blob);
    }

    return ApiClientService.request<ImportSummaryDto>(
      `${moduleConfig.endpoint}/importar/${fileFormat}`,
      WireMapperService.decodeImportSummary,
      { method: 'POST', body: formData },
    );
  }
}
