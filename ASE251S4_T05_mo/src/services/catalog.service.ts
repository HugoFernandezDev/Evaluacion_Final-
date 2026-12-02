import type { CatalogSource, SelectOption } from '../types';
import { ApiClientService } from './api-client.service';
import { WireMapperService } from './wire-mapper.service';

export class CatalogService {
  static async loadCatalog(source: CatalogSource, signal?: AbortSignal): Promise<SelectOption[]> {
    switch (source) {
      case 'crops': {
        const crops = await ApiClientService.request(
          '/cultivos',
          WireMapperService.decodeCropCatalog,
          { signal },
        );
        return crops.map((crop) => ({
          value: String(crop.cropId),
          label: crop.name,
          detail: crop.cropType,
        }));
      }
      case 'allCrops': {
        // Harvested crops become inactive, but past transactions still need their names.
        const [active, inactive] = await Promise.all(
          ['true', 'false'].map((status) =>
            ApiClientService.request(
              `/cultivos/estado/${status}`,
              WireMapperService.decodeCropCatalog,
              { signal },
            ),
          ),
        );
        return [...active, ...inactive].map((crop) => ({
          value: String(crop.cropId),
          label: crop.name,
          detail: crop.cropType,
        }));
      }
      case 'plots': {
        const plots = await ApiClientService.request(
          '/parcelas/estado/true',
          WireMapperService.decodePlotCatalog,
          { signal },
        );
        // Parcelas disponibles primero para facilitar la regla 1:1 (1 cultivo por parcela libre)
        const sorted = [...plots].sort((a, b) => Number(a.inUse) - Number(b.inUse));
        return sorted.map((plot) => ({
          value: plot.id,
          label: `${plot.name} (${plot.id})`,
          detail: plot.inUse
            ? `En uso (${plot.currentCrop ?? 'Ocupada'}) · ${plot.areaHectares} ha`
            : `Disponible · ${plot.areaHectares} ha · ${plot.soilType ?? 'Suelo'}`,
        }));
      }
      case 'supplies': {
        const supplies = await ApiClientService.request(
          '/insumos/estado/true',
          WireMapperService.decodeSupplyCatalog,
          { signal },
        );
        return supplies.map((supply) => ({
          value: supply.id,
          label: supply.name,
          detail: `S/ ${supply.price.toFixed(2)} · stock ${supply.stock} ${supply.unitOfMeasure}`.trim(),
          stock: supply.stock,
          unitOfMeasure: supply.unitOfMeasure,
        }));
      }
      case 'users': {
        const users = await ApiClientService.request(
          '/usuarios/estado/true',
          WireMapperService.decodeUserCatalog,
          { signal },
        );
        return users.map((user) => ({
          value: user.id,
          label: `${user.firstName} ${user.lastName}`.trim(),
          detail: user.role,
        }));
      }
      case 'userNames': {
        const users = await ApiClientService.request(
          '/usuarios/estado/true',
          WireMapperService.decodeUserCatalog,
          { signal },
        );
        // Plots store the manager's name, so homonyms collapse into one option.
        const byName = new Map<string, SelectOption>();
        for (const user of users) {
          const fullName = `${user.firstName} ${user.lastName}`.trim();
          if (fullName && !byName.has(fullName)) {
            byName.set(fullName, { value: fullName, label: fullName, detail: user.role });
          }
        }
        return [...byName.values()].sort((a, b) => a.label.localeCompare(b.label));
      }
      case 'activities': {
        const activities = await ApiClientService.request(
          '/actividades-cultivos/estado/true',
          WireMapperService.decodeActivityCatalog,
          { signal },
        );
        return activities.map((activity) => ({
          value: String(activity.activityId),
          label: `#${activity.activityId} ${activity.activityType}`,
          detail: activity.cropName,
        }));
      }
    }
  }
}
