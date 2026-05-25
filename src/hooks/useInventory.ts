"use client";

import {
    inventoryApi,
    type CreateInventoryItemDto,
    type InventoryListQuery,
    type StockAdjustmentDto,
} from "@/api/inventoryApi";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

const KEYS = {
  all: ["inventory"] as const,
  lists: () => [...KEYS.all, "list"] as const,
  list: (q: InventoryListQuery) => [...KEYS.lists(), q] as const,
  detail: (id: string) => [...KEYS.all, "detail", id] as const,
  lowStock: () => [...KEYS.all, "low-stock"] as const,
  categories: () => [...KEYS.all, "categories"] as const,
  suppliers: () => [...KEYS.all, "suppliers"] as const,
};

export function useInventoryItems(query: InventoryListQuery) {
  return useQuery({
    queryKey: KEYS.list(query),
    queryFn: () => inventoryApi.list(query),
    staleTime: 30_000,
    gcTime: 300_000,
  });
}

export function useInventoryItem(id: string) {
  return useQuery({
    queryKey: KEYS.detail(id),
    queryFn: () => inventoryApi.getById(id),
    enabled: Boolean(id),
  });
}

export function useCreateInventoryItem() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (dto: CreateInventoryItemDto) => inventoryApi.create(dto),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: KEYS.lists() });
      qc.invalidateQueries({ queryKey: KEYS.lowStock() });
    },
  });
}

export function useAdjustStock() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: StockAdjustmentDto) => inventoryApi.adjustStock(input),
    onSuccess: (_data, variables) => {
      qc.invalidateQueries({ queryKey: KEYS.detail(variables.itemId) });
      qc.invalidateQueries({ queryKey: KEYS.lists() });
      qc.invalidateQueries({ queryKey: KEYS.lowStock() });
    },
  });
}

export function useLowStockItems() {
  return useQuery({
    queryKey: KEYS.lowStock(),
    queryFn: () => inventoryApi.getLowStock(),
    staleTime: 60_000,
    refetchInterval: 300_000,
  });
}

export function useCategories() {
  return useQuery({
    queryKey: KEYS.categories(),
    queryFn: () => inventoryApi.listCategories(),
    staleTime: 5 * 60_000,
  });
}

export function useSuppliers() {
  return useQuery({
    queryKey: KEYS.suppliers(),
    queryFn: () => inventoryApi.listSuppliers(),
    staleTime: 5 * 60_000,
  });
}
