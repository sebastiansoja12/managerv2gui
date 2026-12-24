import React from "react";
import {Add, Business, Search} from "components/ui/icons";
import {Alert} from "components/ui";
import pl from "../../../i18n/translate";
import {Tenant} from "../../Tenants/model/Tenant";
import {getTenantIdValue} from "./tenantPanelUtils";

type TenantListProps = {
    error: string;
    filteredTenants: Tenant[];
    loading: boolean;
    query: string;
    selectedTenantId: string;
    onCreate: () => void;
    onQueryChange: (query: string) => void;
    onSelect: (tenant: Tenant) => void;
};

function TenantList({
    error,
    filteredTenants,
    loading,
    query,
    selectedTenantId,
    onCreate,
    onQueryChange,
    onSelect,
}: TenantListProps) {
    return (
        <article className="super-admin-panel super-admin-tenant-list">
            <div className="super-admin-panel-header">
                <div>
                    <h2>{pl.superAdmin.list.title}</h2>
                    <span>{loading ? pl.superAdmin.list.loading : `${filteredTenants.length} ${pl.superAdmin.list.records}`}</span>
                </div>
                <div className="super-admin-search">
                    <Search fontSize="small"/>
                    <input
                        aria-label={pl.superAdmin.list.searchPlaceholder}
                        value={query}
                        onChange={(event) => onQueryChange(event.target.value)}
                        placeholder={pl.superAdmin.list.searchPlaceholder}
                        type="search"
                    />
                </div>
            </div>

            {error ? <Alert severity="error" sx={{mb: 2}}>{error}</Alert> : null}

            <div className="super-admin-tenant-items">
                {filteredTenants.map((tenant) => {
                    const tenantId = getTenantIdValue(tenant);
                    const active = tenantId === selectedTenantId;
                    const tenantActive = tenant.status === "ACTIVE";
                    const statusLabel = tenantActive ? pl.superAdmin.editor.active : pl.superAdmin.editor.inactive;

                    return (
                        <button
                            aria-current={active ? "true" : undefined}
                            className={`super-admin-tenant-item${active ? " is-selected" : ""}`}
                            key={tenantId}
                            onClick={() => onSelect(tenant)}
                            title={tenant.contactEmail}
                            type="button"
                        >
                            <span className="super-admin-avatar">{tenant.companyName.slice(0, 2).toUpperCase()}</span>
                            <span className="super-admin-tenant-item-text">
                                <strong>{tenant.companyName}</strong>
                                <small>#{tenantId}</small>
                            </span>
                            <span
                                aria-label={statusLabel}
                                className={`super-admin-status-dot ${tenantActive ? "is-active" : "is-inactive"}`}
                                role="img"
                                title={statusLabel}
                            />
                        </button>
                    );
                })}

                {!loading && !filteredTenants.length ? (
                    <div className="super-admin-empty-state">
                        <Business fontSize="large"/>
                        <strong>{pl.superAdmin.list.emptyTitle}</strong>
                        <span>{pl.superAdmin.list.emptyDescription}</span>
                        <button className="super-admin-primary-button" onClick={onCreate} type="button">
                            <Add fontSize="small"/>
                            <span>{pl.superAdmin.list.addTenant}</span>
                        </button>
                    </div>
                ) : null}
            </div>
        </article>
    );
}

export default TenantList;
