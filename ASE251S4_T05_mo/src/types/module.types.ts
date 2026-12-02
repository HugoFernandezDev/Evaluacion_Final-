import type { ComponentProps } from 'react';
import type { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import type { FormValues } from './api.types';
import type {
  FieldRecordDto,
  FieldRecordWriteDto,
  MasterEntityDto,
  MasterWriteDto,
  TransactionEntityDto,
  TransactionWriteDto,
} from './domain.types';

export type FieldType =
  | 'text'
  | 'multiline'
  | 'integer'
  | 'decimal'
  | 'email'
  | 'password'
  | 'date'
  | 'options'
  | 'boolean'
  | 'select';

export type CatalogSource = 'crops' | 'allCrops' | 'plots' | 'supplies' | 'users' | 'userNames' | 'activities';

export type IoniconName = ComponentProps<typeof Ionicons>['name'];
export type MaterialIconName = ComponentProps<typeof MaterialCommunityIcons>['name'];

export type IconDefinition =
  | { name: IoniconName; family?: 'ionicons' }
  | { name: MaterialIconName; family: 'material' };

export interface FieldDefinition {
  key: string;
  label: string;
  type: FieldType;
  required?: boolean;
  requiredOnCreate?: boolean;
  options?: readonly string[];
  source?: CatalogSource;
  placeholder?: string;
  min?: number;
  max?: number;
  maxLength?: number;
}

export interface SummaryItem {
  title: string;
  subtitle?: string;
  detail?: string;
  badge?: string;
  value?: string;
}

export type MasterModuleKey = 'supplies' | 'plots' | 'crops' | 'users';
export type TransactionModuleKey = 'harvests' | 'activities' | 'assignments';

export interface MasterModuleConfig {
  key: MasterModuleKey;
  title: string;
  singular: string;
  icon: IconDefinition;
  endpoint: string;
  fields: FieldDefinition[];
  toFormValues: (record: MasterEntityDto) => FormValues;
  toWritePayload: (values: FormValues) => MasterWriteDto;
  buildSummary: (record: MasterEntityDto) => SummaryItem;
  buildRows: (record: MasterEntityDto) => [string, unknown][];
  deleteNote?: string;
}

export interface TransactionDetailDisplayRow {
  id: string;
  title: string;
  subtitle: string;
  value?: string;
}

export interface TransactionModuleConfig {
  key: TransactionModuleKey;
  title: string;
  singular: string;
  icon: IconDefinition;
  endpoint: string;
  listByStatusPath: (active: boolean) => string | null;
  deleteRoute: (id: string) => { path: string; method: 'PATCH' | 'PUT' };
  restoreRoute: (id: string) => { path: string; method: 'PATCH' | 'PUT' };
  headerFields: FieldDefinition[];
  detailConfig: {
    title: string;
    fields: FieldDefinition[];
  };
  toFormState: (record: TransactionEntityDto) => { header: FormValues; details: FormValues[] };
  toWritePayload: (header: FormValues, details: FormValues[]) => TransactionWriteDto;
  buildSummary: (record: TransactionEntityDto) => SummaryItem;
  buildRows: (record: TransactionEntityDto) => [string, unknown][];
  buildDetailRows: (
    record: TransactionEntityDto,
    resolveLabel: (id: string) => string | undefined,
  ) => TransactionDetailDisplayRow[];
}

export interface FieldRecordModuleConfig {
  key: 'field-records';
  title: string;
  singular: string;
  icon: IconDefinition;
  endpoint: string;
  fields: FieldDefinition[];
  toFormValues: (record: FieldRecordDto) => FormValues;
  toWritePayload: (values: FormValues) => FieldRecordWriteDto;
  buildSummary: (record: FieldRecordDto) => SummaryItem;
  buildRows: (record: FieldRecordDto) => [string, unknown][];
}
