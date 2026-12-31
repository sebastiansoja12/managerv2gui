import React, {useCallback, useEffect, useMemo, useRef, useState} from "react";
import {Alert} from "components/ui";
import {Refresh, Search} from "components/ui/icons";
import {getBackendErrorMessage} from "../../../api/errorMessage";
import Department from "../../../class/depots/Department";
import PlatformSystemService from "../../../hooks/PlatformSystemService";
import TenantAdministrationService from "../../../hooks/TenantAdministrationService";
import TenantDirectoryService from "../../../hooks/TenantDirectoryService";
import TenantOperationsService from "../../../hooks/TenantOperationsService";
import pl from "../../../i18n/translate";
import {formatSubscriptionDate} from "../../Subscription/model/Subscription";
import {Tenant} from "../../Tenants/model/Tenant";
import CourierAssignmentRunsDialog from "../tenants/CourierAssignmentRunsDialog";
import {getTenantIdValue} from "../tenants/tenantPanelUtils";
import {
    compareTenantHealth,
    evaluateTenantHealth,
    STATUS_ORDER,
    summarizeDeadLetters,
    TenantHealth,
    TenantHealthIssue,
    TenantHealthIssueType,
    TenantHealthSignals,
    TenantHealthStatus,
} from "./model/TenantHealth";

export type TenantHealthSection = "readModels" | "subscription";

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

/** Up to three requests per tenant; small batches keep the panel away from the backend request limit. */
const TENANT_BATCH_SIZE = 5;

const listOrNull = <T,>(request: Promise<T[]>): Promise<T[] | null> => (
    request.then((items) => (Array.isArray(items) ? items : null)).catch(() => null)
);

const findSubscription = (tenantId: string): Promise<TenantHealthSignals["subscription"]> => (
    TenantAdministrationService.getSubscription(tenantId)
        .then((subscription) => subscription || ("NONE" as const))
        .catch(() => null)
);

const ISSUE_SECTIONS: Partial<Record<TenantHealthIssueType, TenantHealthSection>> = {
    SUBSCRIPTION_MISSING: "subscription",
    SUBSCRIPTION_EXPIRED: "subscription",
    SUBSCRIPTION_NOT_STARTED: "subscription",
    SUBSCRIPTION_ENDING: "subscription",
    REBUILD_FAILED: "readModels",
    REBUILD_STUCK: "readModels",
};

const findSection = (issues: TenantHealthIssue[]) => (
    issues.map((issue) => ISSUE_SECTIONS[issue.type]).find(Boolean)
);

function TenantHealthPanel({tenants, onOpenTenant, onOpenDeadLetters}: TenantHealthPanelProps) {
    const texts = pl.superAdmin.tenantHealth;
    const [rows, setRows] = useState<TenantHealthRow[]>([]);
    const [checkedCount, setCheckedCount] = useState(0);
    const [loading, setLoading] = useState(true);
    const [withoutTenant, setWithoutTenant] = useState(0);
    const [truncated, setTruncated] = useState(false);
    const [error, setError] = useState("");
    const [statusFilter, setStatusFilter] = useState<TenantHealthStatus | "ALL">("ALL");
    const [query, setQuery] = useState("");
    const [runsTenantId, setRunsTenantId] = useState<string | null>(null);
    const [runsDepartments, setRunsDepartments] = useState<Department[]>([]);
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
                const [jobs, runs, subscription] = await Promise.all([
                    listOrNull(TenantAdministrationService.getReadModelJobs(tenantId)),
                    listOrNull(TenantOperationsService.getCourierAssignmentRuns(tenantId)),
                    tenant.status === "ACTIVE" ? findSubscription(tenantId) : ("NOT_APPLICABLE" as const),
                ]);
                return {
                    ...evaluateTenantHealth({
                        deadLetterCount: deadLetters ? deadLetters.countFor(tenantId) : null,
                        jobs,
                        runs,
                        subscription,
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

    useEffect(() => {
        if (!runsTenantId) {
            return undefined;
        }
        let active = true;
        setRunsDepartments([]);
        TenantDirectoryService.getDepartments(runsTenantId)
            .then((departments) => {
                if (active && Array.isArray(departments)) {
                    setRunsDepartments(departments);
                }
            })
            // Without the departments the history still opens and shows their ids.
            .catch(() => undefined);
        return () => {
            active = false;
        };
    }, [runsTenantId]);

    const statusCounts = useMemo(() => STATUS_ORDER
        .map((status) => ({status, count: rows.filter((row) => row.status === status).length}))
        .filter(({status, count}) => count > 0 || status === statusFilter), [rows, statusFilter]);

    const visibleRows = useMemo(() => {
        const normalizedQuery = query.trim().toLowerCase();
        return rows
            .filter((row) => statusFilter === "ALL" || row.status === statusFilter)
            .filter((row) => !normalizedQuery || row.name.toLowerCase().includes(normalizedQuery) || row.tenantId === normalizedQuery);
    }, [query, rows, statusFilter]);

    const openIssue = (tenantId: string, issue: TenantHealthIssue) => {
        if (issue.type === "DEAD_LETTERS") {
            onOpenDeadLetters();
        } else if (issue.type === "RUN_FAILED" || issue.type === "RUN_STUCK") {
            setRunsTenantId(tenantId);
        } else {
            onOpenTenant?.(tenantId, ISSUE_SECTIONS[issue.type]);
        }
    };

    const renderIssue = (tenantId: string, issue: TenantHealthIssue) => {
        const detail = issue.date ? formatSubscriptionDate(issue.date, pl.common.locale) : issue.count;
        const label = issue.type === "SUBSCRIPTION_MISSING" ? texts.issues[issue.type] : `${texts.issues[issue.type]}: ${detail}`;
        return (
            <button className="super-admin-tenant-health-link" key={issue.type} onClick={() => openIssue(tenantId, issue)} type="button">
                {label}
            </button>
        );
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
                <div className="super-admin-member-toolbar super-admin-tenant-health-toolbar">
                    <label className="super-admin-member-search">
                        <Search fontSize="small" />
                        <input aria-label={texts.search} onChange={(event) => setQuery(event.target.value)} placeholder={texts.search} type="search" value={query} />
                    </label>
                    <div aria-label={texts.columns.status} className="super-admin-member-filters" role="group">
                        <button aria-pressed={statusFilter === "ALL"} className={statusFilter === "ALL" ? "is-active" : ""} onClick={() => setStatusFilter("ALL")} type="button">
                            {pl.common.all} <span>{rows.length}</span>
                        </button>
                        {statusCounts.map(({status, count}) => (
                            <button aria-pressed={statusFilter === status} className={statusFilter === status ? "is-active" : ""} key={status} onClick={() => setStatusFilter(status)} type="button">
                                {texts.statuses[status]} <span>{count}</span>
                            </button>
                        ))}
                    </div>
                </div>
            ) : null}

            {rows.length ? (
                <div aria-busy={loading} className="super-admin-directory-table super-admin-member-table">
                    <div className="super-admin-directory-row super-admin-directory-head super-admin-tenant-health-row">
                        <span>{texts.columns.status}</span>
                        <span>{texts.columns.tenant}</span>
                        <span>{texts.columns.issues}</span>
                        <span />
                    </div>
                    {visibleRows.map((row) => (
                        <div className="super-admin-directory-row super-admin-tenant-health-row" key={row.tenantId}>
                            <span>
                                <em className={`super-admin-job-status super-admin-tenant-health-${row.status.toLowerCase()}`}>{texts.statuses[row.status]}</em>
                            </span>
                            <span className="super-admin-member-name">
                                <strong>{row.name}</strong>
                                <small>#{row.tenantId}{row.active ? "" : ` · ${pl.superAdmin.editor.inactive}`}</small>
                            </span>
                            <span className="super-admin-tenant-health-issues">
                                {row.issues.map((issue) => renderIssue(row.tenantId, issue))}
                                {row.failedChecks.length ? (
                                    <small>{texts.notChecked.replace("{checks}", row.failedChecks.map((check) => texts.checks[check]).join(", "))}</small>
                                ) : null}
                                {row.status === "OK" ? <small>{texts.noIssues}</small> : null}
                            </span>
                            <span>
                                <button
                                    aria-label={`${texts.open}: ${row.name}`}
                                    className="super-admin-secondary-button super-admin-compact-button"
                                    onClick={() => onOpenTenant?.(row.tenantId, findSection(row.issues))}
                                    type="button"
                                >
                                    {texts.open}
                                </button>
                            </span>
                        </div>
                    ))}
                    {!visibleRows.length ? <div className="super-admin-directory-empty">{texts.noMatches}</div> : null}
                </div>
            ) : null}

            <CourierAssignmentRunsDialog
                departments={runsDepartments}
                onClose={() => setRunsTenantId(null)}
                open={runsTenantId !== null}
                tenantId={runsTenantId || ""}
            />
        </section>
    );
}

export default TenantHealthPanel;
