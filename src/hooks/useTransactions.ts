"use client";

import {
    transactionApi,
    type CreateTransactionDto,
    type TransactionListQuery,
} from "@/api/transactionApi";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

const KEYS = {
  all: ["transactions"] as const,
  lists: () => [...KEYS.all, "list"] as const,
  list: (q: TransactionListQuery) => [...KEYS.lists(), q] as const,
  detail: (id: string) => [...KEYS.all, "detail", id] as const,
};

export function useTransactions(query: TransactionListQuery = {}) {
  return useQuery({
    queryKey: KEYS.list(query),
    queryFn: () => transactionApi.list(query),
    staleTime: 30_000,
  });
}

export function useTransaction(id: string) {
  return useQuery({
    queryKey: KEYS.detail(id),
    queryFn: () => transactionApi.getById(id),
    enabled: Boolean(id),
  });
}

export function useCreateTransaction() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (dto: CreateTransactionDto) => transactionApi.create(dto),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: KEYS.lists() });
    },
  });
}

export function useConfirmTransaction() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => transactionApi.confirm(id),
    onSuccess: (_data, id) => {
      qc.invalidateQueries({ queryKey: KEYS.lists() });
      qc.invalidateQueries({ queryKey: KEYS.detail(id) });
      // Stock + ledger changed too
      qc.invalidateQueries({ queryKey: ["inventory"] });
      qc.invalidateQueries({ queryKey: ["ledger"] });
    },
  });
}

export function useCancelTransaction() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => transactionApi.cancel(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: KEYS.lists() });
    },
  });
}
