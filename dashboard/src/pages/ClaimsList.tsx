import { useNavigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import { useTranslation } from "../i18n/context";
import { useClaimIntake } from "../hooks/useClaimIntake";
import { useClaimsList } from "../hooks/useClaimsList";
import { ROWS_PER_PAGE_OPTIONS } from "../components/claims/filterOptions";
import LoadingState from "../components/ui/LoadingState";
import ErrorState from "../components/ui/ErrorState";
import DataTable from "../components/ui/DataTable";
import Pagination from "../components/ui/Pagination";
import AddClaimModal from "../components/ui/AddClaimModal";
import PolicyVerificationModal from "../components/ui/PolicyVerificationModal";
import { buildClaimColumns } from "../components/claims/claimsColumns";
import ClaimsBanners from "../components/claims/ClaimsBanners";
import ClaimsFilters from "../components/claims/ClaimsFilters";
import ClaimsPageHeader from "../components/claims/ClaimsPageHeader";
import ClaimStatsGrid from "../components/claims/ClaimStatsGrid";
import type { ClaimSummary } from "../types";
import { getDefaultFnolEntryRoute } from "../utils/fnolEntryRoute";

export interface ClaimsListProps {
  useModalIntake?: boolean;
}

export default function ClaimsList({
  useModalIntake = false,
}: ClaimsListProps = {}) {
  const { user } = useAuth();
  const { t } = useTranslation();
  const navigate = useNavigate();

  const {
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
  } = useClaimsList();

  const intake = useClaimIntake({
    onCreated: () => void loadClaims(),
  });

  function openAssign(claim: ClaimSummary) {
    navigate(`/map?claim=${encodeURIComponent(claim.id)}`);
  }

  const columns = buildClaimColumns({
    role: user?.role ?? null,
    onAssign: openAssign,
    t,
  });

  const tableFooter = (
    <Pagination
      currentPage={currentPage}
      totalPages={totalPages}
      rowsPerPage={rowsPerPage}
      rowsPerPageOptions={ROWS_PER_PAGE_OPTIONS}
      onPageChange={setPage}
      onRowsPerPageChange={(rows) => {
        setRowsPerPage(rows);
        setPage(1);
      }}
    />
  );

  if (loading && claims.length === 0) {
    return <LoadingState message={t("claims.loading")} />;
  }

  if (error && claims.length === 0) {
    return <ErrorState message={error} onRetry={() => void loadClaims()} />;
  }

  return (
    <div className="space-y-6">
      <ClaimsBanners error={errorBanner} />

      <ClaimsPageHeader
        organizationName={user?.organizationName}
        onAddClaim={() => {
          clearErrorBanner();
          if (useModalIntake) {
            intake.openPolicyVerification();
          } else {
            navigate(getDefaultFnolEntryRoute());
          }
        }}
      />

      <ClaimStatsGrid claims={claims} loading={loading} />

      <ClaimsFilters
        search={search}
        statusFilter={statusFilter}
        dateRange={dateRange}
        overdueOnly={overdueOnly}
        totalFiltered={filteredClaims.length}
        totalClaims={claims.length}
        onSearchChange={onSearchChange}
        onStatusChange={applyStatusFilter}
        onDateRangeChange={onDateRangeChange}
        onOverdueToggle={applyOverdueFilter}
        onReset={resetFilters}
      />

      <DataTable
        columns={columns}
        data={pagedClaims}
        emptyMessage={t("claims.empty")}
        keyExtractor={(claim) => claim.id}
        footer={tableFooter}
      />

      <PolicyVerificationModal
        isOpen={intake.isPolicyVerificationOpen}
        onClose={intake.closeVerification}
        onVerified={intake.handlePolicyVerified}
      />

      <AddClaimModal
        isOpen={intake.isCreateModalOpen}
        onClose={intake.closeCreate}
        onSubmit={intake.handleCreate}
        verifiedPolicy={intake.verifiedPolicy}
      />
    </div>
  );
}
