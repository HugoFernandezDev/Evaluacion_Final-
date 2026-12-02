import type {
  TransactionEntityDto,
  TransactionModuleConfig,
  TransactionWriteDto,
} from '../types';
import { ApiClientService } from './api-client.service';
import { WireMapperService } from './wire-mapper.service';

export class TransactionService {
  static async list(
    moduleConfig: TransactionModuleConfig,
    active: boolean,
    signal?: AbortSignal,
  ): Promise<TransactionEntityDto[]> {
    const statusPath = moduleConfig.listByStatusPath(active);
    const records = await ApiClientService.request<TransactionEntityDto[]>(
      statusPath ?? moduleConfig.endpoint,
      (raw) => WireMapperService.decodeTransactionList(moduleConfig.key, raw),
      { signal },
    );
    return statusPath ? records : records.filter((record) => record.active === active);
  }

  static getById(
    moduleConfig: TransactionModuleConfig,
    id: string,
    signal?: AbortSignal,
  ): Promise<TransactionEntityDto> {
    return ApiClientService.request<TransactionEntityDto>(
      `${moduleConfig.endpoint}/${id}`,
      (raw) => WireMapperService.decodeTransaction(moduleConfig.key, raw),
      { signal },
    );
  }

  static create(
    moduleConfig: TransactionModuleConfig,
    data: TransactionWriteDto,
  ): Promise<TransactionEntityDto> {
    const wirePayload = WireMapperService.encodeTransactionPayload(moduleConfig.key, data);
    return ApiClientService.request<TransactionEntityDto>(
      moduleConfig.endpoint,
      (raw) => WireMapperService.decodeTransaction(moduleConfig.key, raw),
      {
        method: 'POST',
        body: JSON.stringify(wirePayload),
      },
    );
  }

  static update(
    moduleConfig: TransactionModuleConfig,
    id: string,
    data: TransactionWriteDto,
  ): Promise<TransactionEntityDto> {
    const wirePayload = WireMapperService.encodeTransactionPayload(moduleConfig.key, data);
    return ApiClientService.request<TransactionEntityDto>(
      `${moduleConfig.endpoint}/${id}`,
      (raw) => WireMapperService.decodeTransaction(moduleConfig.key, raw),
      {
        method: 'PUT',
        body: JSON.stringify(wirePayload),
      },
    );
  }

  static remove(
    moduleConfig: TransactionModuleConfig,
    id: string,
  ): Promise<TransactionEntityDto> {
    const route = moduleConfig.deleteRoute(id);
    return ApiClientService.request<TransactionEntityDto>(
      route.path,
      (raw) => WireMapperService.decodeTransaction(moduleConfig.key, raw),
      { method: route.method },
    );
  }

  static restore(
    moduleConfig: TransactionModuleConfig,
    id: string,
  ): Promise<TransactionEntityDto> {
    const route = moduleConfig.restoreRoute(id);
    return ApiClientService.request<TransactionEntityDto>(
      route.path,
      (raw) => WireMapperService.decodeTransaction(moduleConfig.key, raw),
      { method: route.method },
    );
  }
}
