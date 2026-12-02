import { useCallback, useMemo, useState } from 'react';
import { DEFAULT_STATUS_FILTER, matchesStatusFilter } from '../constants/statusFilters';
import type { StatusFilter } from '../constants/statusFilters';

export interface UseFilteredPaginationOptions<T> {
  items: T[];
  initialPageSize?: number;
  getIsActive?: (item: T) => boolean;
  matchesQuery: (item: T, normalizedQuery: string) => boolean;
}

export function useFilteredPagination<T>({
  items,
  initialPageSize = 10,
  getIsActive,
  matchesQuery,
}: UseFilteredPaginationOptions<T>) {
  const [searchTerm, setSearchTermState] = useState('');
  const [statusFilter, setStatusFilterState] = useState<StatusFilter>(DEFAULT_STATUS_FILTER);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSizeState] = useState(initialPageSize);

  const setSearchTerm = useCallback((value: string) => {
    setSearchTermState(value);
    setCurrentPage(1);
  }, []);

  const setStatusFilter = useCallback((value: StatusFilter) => {
    setStatusFilterState(value);
    setCurrentPage(1);
  }, []);

  const setPageSize = useCallback((value: number) => {
    setPageSizeState(value);
    setCurrentPage(1);
  }, []);

  const filteredItems = useMemo(() => {
    const normalizedQuery = searchTerm.trim().toLowerCase();
    return items.filter((item) => {
      if (getIsActive) {
        const isActive = getIsActive(item);
        if (!matchesStatusFilter(statusFilter, isActive)) return false;
      }
      if (normalizedQuery !== '') {
        return matchesQuery(item, normalizedQuery);
      }
      return true;
    });
  }, [items, searchTerm, statusFilter, getIsActive, matchesQuery]);

  const totalItems = filteredItems.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const safeCurrentPage = Math.min(currentPage, totalPages);

  const paginatedItems = useMemo(() => {
    const start = (safeCurrentPage - 1) * pageSize;
    return filteredItems.slice(start, start + pageSize);
  }, [filteredItems, safeCurrentPage, pageSize]);

  const activeCount = useMemo(
    () => (getIsActive ? items.filter((item) => getIsActive(item)).length : items.length),
    [items, getIsActive],
  );
  const inactiveCount = items.length - activeCount;
  const hasActiveFilters = searchTerm.trim().length > 0 || statusFilter !== DEFAULT_STATUS_FILTER;

  const clearFilters = useCallback(() => {
    setSearchTermState('');
    setStatusFilterState(DEFAULT_STATUS_FILTER);
    setCurrentPage(1);
  }, []);

  return {
    searchTerm,
    setSearchTerm,
    statusFilter,
    setStatusFilter,
    currentPage: safeCurrentPage,
    setCurrentPage,
    pageSize,
    setPageSize,
    filteredItems,
    paginatedItems,
    totalItems,
    totalPages,
    activeCount,
    inactiveCount,
    hasActiveFilters,
    clearFilters,
  };
}
