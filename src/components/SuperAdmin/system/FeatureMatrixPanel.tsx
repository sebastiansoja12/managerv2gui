import React, {useEffect, useMemo, useState} from "react";
import {Alert} from "components/ui";
import {CheckCircle, Close, Search} from "components/ui/icons";
import {getBackendErrorMessage} from "../../../api/errorMessage";
import TenantService from "../../../hooks/TenantService";
import pl from "../../../i18n/translate";
import {Feature, hasFeature, Tenant, tenantToDraft} from "../../Tenants/model/Tenant";
import {getFeatureLabels} from "../tenants/featureLabels";
import {getTenantIdValue, toUpdateRequest, withFeature} from "../tenants/tenantPanelUtils";

type FeatureMatrixPanelProps = {
    tenants?: Tenant[];
    onTenantSaved?: (tenant: Tenant) => void;
};

const cellKey = (tenantId: string, feature: Feature) => `${tenantId}:${feature}`;

function FeatureMatrixPanel({tenants: providedTenants, onTenantSaved}: FeatureMatrixPanelProps) {
    const texts = pl.superAdmin.featureMatrix;
    const features = getFeatureLabels();
    const [loadedTenants, setLoadedTenants] = useState<Tenant[]>([]);
    const [loading, setLoading] = useState(!providedTenants);
    const [error, setError] = useState("");
    const [query, setQuery] = useState("");
    const [savingCell, setSavingCell] = useState("");

    useEffect(() => {
        if (providedTenants) {
            return;
        }
        TenantService.getAll()
            .then((response) => setLoadedTenants(Array.isArray(response.data) ? response.data : []))
            .catch((requestError) => setError(getBackendErrorMessage(requestError, texts.loadError)))
            .finally(() => setLoading(false));
    }, [providedTenants, texts.loadError]);

    const tenants = providedTenants || loadedTenants;

    const visibleTenants = useMemo(() => {
        const normalizedQuery = query.trim().toLowerCase();
        return tenants.filter((tenant) => !normalizedQuery
            || tenant.companyName?.toLowerCase().includes(normalizedQuery)
            || getTenantIdValue(tenant).includes(normalizedQuery));
    }, [tenants, query]);

    const adoption = useMemo(() => new Map(features.map((feature) => [
        feature.key,
        tenants.filter((tenant) => hasFeature(tenant.configuration, feature.key)).length,
    ])), [features, tenants]);

    const toggle = (tenant: Tenant, feature: Feature) => {
        const tenantId = getTenantIdValue(tenant);
        const draft = tenantToDraft(tenant);
        const nextValue = !hasFeature(draft.configuration, feature);
        setSavingCell(cellKey(tenantId, feature));
        setError("");
        TenantService.update(tenantId, toUpdateRequest(withFeature(draft, feature, nextValue)))
            .then((response) => {
                const savedTenant = response.data;
                if (!providedTenants) {
                    setLoadedTenants((current) => current.map((currentTenant) => (
                        getTenantIdValue(currentTenant) === tenantId ? savedTenant : currentTenant
                    )));
                }
                onTenantSaved?.(savedTenant);
            })
            .catch((requestError) => setError(getBackendErrorMessage(requestError, texts.saveError)))
            .finally(() => setSavingCell(""));
    };

    return (
        <section className="super-admin-module-section">
            <div className="super-admin-module-heading super-admin-module-heading-actions">
                <div>
                    <span className="super-admin-kicker">{pl.superAdmin.layout.kicker}</span>
                    <h2>{texts.title}</h2>
                    <p>{texts.subtitle}</p>
                </div>
                <label className="super-admin-member-search">
                    <Search fontSize="small" />
                    <input aria-label={texts.search} onChange={(event) => setQuery(event.target.value)} placeholder={texts.search} type="search" value={query} />
                </label>
            </div>

            {error ? <Alert severity="error">{error}</Alert> : null}

            <div className="super-admin-feature-matrix-scroll">
                <table className="super-admin-feature-matrix">
                    <thead>
                        <tr>
                            <th scope="col">{texts.tenant}</th>
                            {features.map((feature) => (
                                <th key={feature.key} scope="col" title={feature.hint}>
                                    <span>{feature.label}</span>
                                    <small>{texts.adoption.replace("{count}", String(adoption.get(feature.key) || 0)).replace("{total}", String(tenants.length))}</small>
                                </th>
                            ))}
                        </tr>
                    </thead>
                    <tbody>
                        {visibleTenants.map((tenant) => {
                            const tenantId = getTenantIdValue(tenant);
                            return (
                                <tr key={tenantId}>
                                    <th scope="row">
                                        <strong>{tenant.companyName}</strong>
                                        <small>#{tenantId}{tenant.status !== "ACTIVE" ? ` · ${pl.superAdmin.editor.inactive}` : ""}</small>
                                    </th>
                                    {features.map((feature) => {
                                        const enabled = Boolean(hasFeature(tenant.configuration, feature.key));
                                        const saving = savingCell === cellKey(tenantId, feature.key);
                                        return (
                                            <td key={feature.key}>
                                                <button
                                                    aria-label={`${tenant.companyName}: ${feature.label}`}
                                                    aria-pressed={enabled}
                                                    className={`super-admin-matrix-cell${enabled ? " is-enabled" : ""}`}
                                                    disabled={Boolean(savingCell)}
                                                    onClick={() => toggle(tenant, feature.key)}
                                                    title={enabled ? pl.superAdmin.workspace.enabled : pl.superAdmin.workspace.disabled}
                                                    type="button"
                                                >
                                                    {saving ? "…" : enabled ? <CheckCircle fontSize="small" /> : <Close fontSize="small" />}
                                                </button>
                                            </td>
                                        );
                                    })}
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
                {!loading && !visibleTenants.length ? <div className="super-admin-directory-empty">{texts.empty}</div> : null}
            </div>
        </section>
    );
}

export default FeatureMatrixPanel;
