import React, {useCallback, useEffect, useMemo, useState} from "react";
import {Alert, Select} from "components/ui";
import {Refresh} from "components/ui/icons";
import {getBackendErrorMessage} from "../../../api/errorMessage";
import TenantService from "../../../hooks/TenantService";
import PlatformAuditService from "../../../hooks/PlatformAuditService";
import pl from "../../../i18n/translate";
import {Tenant} from "../../Tenants/model/Tenant";
import {getTenantIdValue} from "../tenants/tenantPanelUtils";
import {PlatformAuditEntry} from "./model/PlatformAuditEntry";

const formatTime = (value: string) => {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? value : date.toLocaleString(pl.common.locale);
};

function PlatformAuditPanel() {
    const [entries, setEntries] = useState<PlatformAuditEntry[]>([]);
    const [tenants, setTenants] = useState<Tenant[]>([]);
    const [tenantId, setTenantId] = useState("");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        TenantService.getAll()
            .then((response) => setTenants(Array.isArray(response.data) ? response.data : []))
            .catch(() => setTenants([]));
    }, []);

    const loadEntries = useCallback(() => {
        setLoading(true);
        setError("");
        PlatformAuditService.getLatest(tenantId)
            .then(setEntries)
            .catch((requestError) => setError(getBackendErrorMessage(requestError, pl.superAdmin.audit.loadError)))
            .finally(() => setLoading(false));
    }, [tenantId]);

    useEffect(() => {
        loadEntries();
    }, [loadEntries]);

    const tenantNames = useMemo(() => new Map(tenants.map((tenant) => [getTenantIdValue(tenant), tenant.companyName])), [tenants]);

    const tenantLabel = (entry: PlatformAuditEntry) => {
        if (entry.tenantId === null || entry.tenantId === undefined) {
            return pl.common.dash;
        }
        const tenantKey = String(entry.tenantId);
        return tenantNames.get(tenantKey) ? `${tenantNames.get(tenantKey)} · #${tenantKey}` : `#${tenantKey}`;
    };

    return (
        <section className="super-admin-module-section">
            <div className="super-admin-module-heading super-admin-module-heading-actions">
                <div>
                    <span className="super-admin-kicker">{pl.superAdmin.layout.kicker}</span>
                    <h2>{pl.superAdmin.audit.title}</h2>
                    <p>{pl.superAdmin.audit.subtitle}</p>
                </div>
                <div className="super-admin-module-heading-buttons">
                    <Select
                        aria-label={pl.superAdmin.audit.tenant}
                        value={tenantId}
                        onChange={(event) => setTenantId(event.target.value)}
                    >
                        <option value="">{pl.superAdmin.audit.allTenants}</option>
                        {tenants.map((tenant) => (
                            <option key={getTenantIdValue(tenant)} value={getTenantIdValue(tenant)}>
                                {tenant.companyName} · #{getTenantIdValue(tenant)}
                            </option>
                        ))}
                    </Select>
                    <button aria-label={pl.superAdmin.audit.refresh} className="super-admin-icon-button" disabled={loading} onClick={loadEntries} type="button">
                        <Refresh fontSize="small" />
                    </button>
                </div>
            </div>

            {error ? <Alert severity="error">{error}</Alert> : null}

            <div className="super-admin-directory-table super-admin-member-table">
                <div className="super-admin-directory-row super-admin-directory-head super-admin-audit-row">
                    <span>{pl.superAdmin.audit.time}</span>
                    <span>{pl.superAdmin.audit.owner}</span>
                    <span>{pl.superAdmin.audit.tenant}</span>
                    <span>{pl.superAdmin.audit.action}</span>
                    <span>{pl.superAdmin.audit.result}</span>
                </div>
                {entries.map((entry) => (
                    <div className="super-admin-directory-row super-admin-audit-row" key={entry.id}>
                        <span className="super-admin-audit-time">{formatTime(entry.createdAt)}</span>
                        <span className="super-admin-member-name">
                            <strong>@{entry.platformOwnerUsername}</strong>
                            <small>{entry.impersonation ? pl.superAdmin.audit.impersonation : pl.superAdmin.audit.panel}</small>
                        </span>
                        <span>{tenantLabel(entry)}</span>
                        <span className="super-admin-audit-action">
                            <em className={`super-admin-audit-method super-admin-audit-method-${entry.httpMethod.toLowerCase()}`}>{entry.httpMethod}</em>
                            <code title={entry.path}>{entry.path}</code>
                        </span>
                        <span className={`super-admin-member-role ${entry.success ? "super-admin-member-role-supplier" : "super-admin-member-role-admin"}`}>
                            {entry.success ? pl.superAdmin.audit.success : pl.superAdmin.audit.failure} · {entry.statusCode}
                        </span>
                    </div>
                ))}
                {!loading && !entries.length ? <div className="super-admin-directory-empty">{pl.superAdmin.audit.empty}</div> : null}
            </div>
        </section>
    );
}

export default PlatformAuditPanel;
