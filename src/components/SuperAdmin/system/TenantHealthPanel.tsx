import React, {useCallback, useEffect, useRef, useState} from "react";
import {Alert} from "components/ui";
import {Refresh} from "components/ui/icons";
import {getBackendErrorMessage} from "../../../api/errorMessage";
import PlatformSystemService from "../../../hooks/PlatformSystemService";
import TenantAdministrationService from "../../../hooks/TenantAdministrationService";
import TenantOperationsService from "../../../hooks/TenantOperationsService";
import pl from "../../../i18n/translate";
import {Tenant} from "../../Tenants/model/Tenant";
import {getTenantIdValue} from "../tenants/tenantPanelUtils";
import {
    compareTenantHealth,
    evaluateTenantHealth,
    summarizeDeadLetters,
    TenantHealth,
    TenantHealthIssue,
} from "./model/TenantHealth";

export type TenantHealthSection = "readModels";

type TenantHealthPanelProps = {
    tenants: Tenant[];
    onOpenTenant?: (tenantId: string, section?: TenantHealthSection) => void;
    onOpenDeadLetters: () => void;
};

type TenantHealthRow = TenantHealth & {
    tenantId: string;
    name: string;
    active: boolean;
};

/** Two requests per tenant; small batches keep the panel away from the backend request limit. */
const TENANT_BATCH_SIZE = 5;

const listOrNull = <T,>(request: Promise<T[]>): Promise<T[] | null> => (
    request.then((items) => (Array.isArray(items) ? items : null)).catch(() => null)
);

const hasRebuildIssue = (issue: TenantHealthIssue) => issue.type === "REBUILD_FAILED" || issue.type === "REBUILD_STUCK";

function TenantHealthPanel({tenants, onOpenTenant, onOpenDeadLetters}: TenantHealthPanelProps) {
    const texts = pl.superAdmin.tenantHealth;
    const [rows, setRows] = useState<TenantHealthRow[]>([]);
    const [checkedCount, setCheckedCount] = useState(0);
    const [loading, setLoading] = useState(true);
    const [withoutTenant, setWithoutTenant] = useState(0);
    const [truncated, setTruncated] = useState(false);
    const [error, setError] = useState("");
    const currentLoad = useRef(0);

    const load = useCallback(async () => {
        currentLoad.current += 1;
        const loadId = currentLoad.current;
        const isStale = () => loadId !== currentLoad.current;
        setLoading(true);
        setCheckedCount(0);
        setError("");

        const deadLetters = await PlatformSystemService.getDeadLetters("NEW")
            .then(summarizeDeadLetters)
            .catch((requestError) => {
                if (!isStale()) {
                    setError(getBackendErrorMessage(requestError, texts.deadLettersError));
                }
                return null;
            });

        const loadedRows: TenantHealthRow[] = [];
        for (let start = 0; start < tenants.length && !isStale(); start += TENANT_BATCH_SIZE) {
            const batch = await Promise.all(tenants.slice(start, start + TENANT_BATCH_SIZE).map(async (tenant) => {
                const tenantId = getTenantIdValue(tenant);
                const [jobs, runs] = await Promise.all([
                    listOrNull(TenantAdministrationService.getReadModelJobs(tenantId)),
                    listOrNull(TenantOperationsService.getCourierAssignmentRuns(tenantId)),
                ]);
                return {
                    ...evaluateTenantHealth({
                        deadLetterCount: deadLetters ? deadLetters.countFor(tenantId) : null,
                        jobs,
                        runs,
                    }),
                    tenantId,
                    name: tenant.companyName,
                    active: tenant.status === "ACTIVE",
                };
            }));
            loadedRows.push(...batch);
            if (!isStale()) {
                setCheckedCount(loadedRows.length);
            }
        }

        if (isStale()) {
            return;
        }
        setWithoutTenant(deadLetters?.withoutTenant || 0);
        setTruncated(Boolean(deadLetters?.truncated));
        setRows(loadedRows.sort(compareTenantHealth));
        setLoading(false);
    }, [tenants, texts.deadLettersError]);

    useEffect(() => {
        void load();
        return () => {
            currentLoad.current += 1;
        };
    }, [load]);

    const renderIssue = (issue: TenantHealthIssue) => {
        const label = `${texts.issues[issue.type]}: ${issue.count}`;
        return issue.type === "DEAD_LETTERS"
            ? <button className="super-admin-tenant-health-link" key={issue.type} onClick={onOpenDeadLetters} type="button">{label}</button>
            : <span key={issue.type}>{label}</span>;
    };

    return (
        <section className="super-admin-module-section super-admin-tenant-health">
            <div className="super-admin-module-heading super-admin-module-heading-actions">
                <div>
                    <span className="super-admin-kicker">{pl.superAdmin.layout.kicker}</span>
                    <h2>{texts.title}</h2>
                    <p>{texts.subtitle}</p>
                </div>
                <button className="super-admin-secondary-button" disabled={loading} onClick={() => void load()} type="button">
                    <Refresh fontSize="small" />{texts.refresh}
                </button>
            </div>

            {error ? <Alert severity="error">{error}</Alert> : null}
            {truncated ? <Alert severity="warning">{texts.truncated}</Alert> : null}
            {withoutTenant ? <Alert severity="info">{texts.withoutTenant.replace("{count}", String(withoutTenant))}</Alert> : null}
            {loading ? (
                <p className="super-admin-form-hint" role="status">
                    {texts.loading.replace("{checked}", String(checkedCount)).replace("{total}", String(tenants.length))}
                </p>
            ) : null}
            {!loading && !rows.length ? <div className="super-admin-directory-empty">{texts.empty}</div> : null}

            {rows.length ? (
                <div aria-busy={loading} className="super-admin-directory-table super-admin-member-table">
                    <div className="super-admin-directory-row super-admin-directory-head super-admin-tenant-health-row">
                        <span>{texts.columns.status}</span>
                        <span>{texts.columns.tenant}</span>
                        <span>{texts.columns.issues}</span>
                        <span />
                    </div>
                    {rows.map((row) => (
                        <div className="super-admin-directory-row super-admin-tenant-health-row" key={row.tenantId}>
                            <span>
                                <em className={`super-admin-job-status super-admin-tenant-health-${row.status.toLowerCase()}`}>{texts.statuses[row.status]}</em>
                            </span>
                            <span className="super-admin-member-name">
                                <strong>{row.name}</strong>
                                <small>#{row.tenantId}{row.active ? "" : ` · ${pl.superAdmin.editor.inactive}`}</small>
                            </span>
                            <span className="super-admin-tenant-health-issues">
                                {row.issues.map(renderIssue)}
                                {row.failedChecks.length ? (
                                    <small>{texts.notChecked.replace("{checks}", row.failedChecks.map((check) => texts.checks[check]).join(", "))}</small>
                                ) : null}
                                {row.status === "OK" ? <small>{texts.noIssues}</small> : null}
                            </span>
                            <span>
                                <button
                                    aria-label={`${texts.open}: ${row.name}`}
                                    className="super-admin-secondary-button super-admin-compact-button"
                                    onClick={() => onOpenTenant?.(row.tenantId, row.issues.some(hasRebuildIssue) ? "readModels" : undefined)}
                                    type="button"
                                >
                                    {texts.open}
                                </button>
                            </span>
                        </div>
                    ))}
                </div>
            ) : null}
        </section>
    );
}

export default TenantHealthPanel;
