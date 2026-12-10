import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { getClaims } from "../api/claims.service";
import { getApiErrorMessage } from "../api/client";
import { ATTENTION_STATUSES, isOverdue } from "../utils/attention";
import { ALL_CLAIM_STATUSES, getDateCutoff } from "../utils/claims";
import type { ClaimStatus, ClaimSummary } from "../types";
import type { DateRangeFilter } from "../utils/claims";

function readStatusParam(value: string | null): "" | ClaimStatus {
  return value && ALL_CLAIM_STATUSES.includes(value as ClaimStatus)
    ? (value as ClaimStatus)
    : "";
}

const DEFAULT_ROWS_PER_PAGE = 25;

export interface UseClaimsListResult {
  claims: ClaimSummary[];
  loading: boolean;
  error: string;
  errorBanner: string;
  clearErrorBanner: () => void;

  loadClaims: () => Promise<void>;

  search: string;
  statusFilter: "" | ClaimStatus;
  dateRange: DateRangeFilter;

  overdueOnly: boolean;

  onSearchChange: (value: string) => void;

  applyStatusFilter: (value: "" | ClaimStatus) => void;
  onDateRangeChange: (value: DateRangeFilter) => void;
  applyOverdueFilter: (active: boolean) => void;
  resetFilters: () => void;

  filteredClaims: ClaimSummary[];
  pagedClaims: ClaimSummary[];
  currentPage: number;
  totalPages: number;
  rowsPerPage: number;
  setPage: (page: number) => void;
  setRowsPerPage: (rows: number) => void;
}

export function useClaimsList(): UseClaimsListResult {
  const [searchParams, setSearchParams] = useSearchParams();

  const [claims, setClaims] = useState<ClaimSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [errorBanner, setErrorBanner] = useState("");

  const claimsRef = useRef<ClaimSummary[]>([]);

  const loadClaims = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const data = await getClaims();
      claimsRef.current = data;
      setClaims(data);
    } catch (requestError) {
      const message = getApiErrorMessage(requestError);
      if (claimsRef.current.length > 0) {
        setErrorBanner(message);
      } else {
        setError(message);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadClaims();
  }, [loadClaims]);

  const clearErrorBanner = useCallback(() => setErrorBanner(""), []);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"" | ClaimStatus>(() =>
    readStatusParam(searchParams.get("status")),
  );
  const [dateRange, setDateRange] = useState<DateRangeFilter>("all");
  const [page, setPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(DEFAULT_ROWS_PER_PAGE);

  const overdueOnly = searchParams.get("sla") === "overdue";

  useEffect(() => {
    const fromUrl = readStatusParam(searchParams.get("status"));
    setStatusFilter(fromUrl);
  }, [searchParams]);

  const applyStatusFilter = useCallback(
    (value: "" | ClaimStatus) => {
      setStatusFilter(value);
      setPage(1);

      const next = new URLSearchParams(searchParams);
      if (value) {
        next.set("status", value);
      } else {
        next.delete("status");
      }
      setSearchParams(next, { replace: true });
    },
    [searchParams, setSearchParams],
  );

  const applyOverdueFilter = useCallback(
    (active: boolean) => {
      setPage(1);

      const next = new URLSearchParams(searchParams);
      if (active) {
        next.set("sla", "overdue");
      } else {
        next.delete("sla");
      }
      setSearchParams(next, { replace: true });
    },
    [searchParams, setSearchParams],
  );

  const onSearchChange = useCallback((value: string) => {
    setSearch(value);
    setPage(1);
  }, []);

  const onDateRangeChange = useCallback((value: DateRangeFilter) => {
    setDateRange(value);
    setPage(1);
  }, []);

  const resetFilters = useCallback(() => {
    setSearch("");
    setDateRange("all");
    setPage(1);
    const next = new URLSearchParams(searchParams);
    next.delete("status");
    next.delete("sla");
    setSearchParams(next, { replace: true });
    setStatusFilter("");
  }, [searchParams, setSearchParams]);

  const filteredClaims = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();
    const dateCutoff = getDateCutoff(dateRange);

    return claims.filter((claim) => {
      const matchesSearch =
        !normalizedSearch ||
        claim.claimNumber.toLowerCase().includes(normalizedSearch) ||
        claim.customerName.toLowerCase().includes(normalizedSearch);

      const matchesStatus = !statusFilter || claim.status === statusFilter;

      const matchesDate =
        !dateCutoff || new Date(claim.createdAt) >= dateCutoff;

      const matchesSla =
        !overdueOnly ||
        (ATTENTION_STATUSES.includes(claim.status) &&
          isOverdue(claim.createdAt));

      return matchesSearch && matchesStatus && matchesDate && matchesSla;
    });
  }, [claims, search, statusFilter, dateRange, overdueOnly]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredClaims.length / rowsPerPage),
  );
  const currentPage = Math.min(page, totalPages);

  const pagedClaims = useMemo(() => {
    const start = (currentPage - 1) * rowsPerPage;
    return filteredClaims.slice(start, start + rowsPerPage);
  }, [filteredClaims, currentPage, rowsPerPage]);

  return {
    claims,
    loading,
    error,
    errorBanner,
    clearErrorBanner,
    loadClaims,

    search,
    statusFilter,
    dateRange,
    overdueOnly,
    onSearchChange,
    applyStatusFilter,
    onDateRangeChange,
    applyOverdueFilter,
    resetFilters,

    filteredClaims,
    pagedClaims,
    currentPage,
    totalPages,
    rowsPerPage,
    setPage,
    setRowsPerPage,
  };
}
