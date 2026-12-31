import {isReadModelJobRunning, ReadModelRebuildJob} from "../../tenants/model/TenantAdministration";
import {DepartmentAssignmentRun} from "../../tenants/model/TenantOperations";
import {DeadLetter} from "./SystemStatus";

export type TenantHealthStatus = "CRITICAL" | "WARNING" | "UNKNOWN" | "OK";

export type TenantHealthIssueType = "DEAD_LETTERS" | "REBUILD_FAILED" | "RUN_FAILED" | "REBUILD_STUCK" | "RUN_STUCK";

export type TenantHealthCheck = "DEAD_LETTERS" | "REBUILDS" | "RUNS";

export type TenantHealthIssue = {
    type: TenantHealthIssueType;
    count: number;
};

export type TenantHealth = {
    status: TenantHealthStatus;
    issues: TenantHealthIssue[];
    failedChecks: TenantHealthCheck[];
};

/** A null signal means that the check could not be loaded. */
export type TenantHealthSignals = {
    deadLetterCount: number | null;
    jobs: ReadModelRebuildJob[] | null;
    runs: DepartmentAssignmentRun[] | null;
};

/** The backend returns at most this many dead letters (IntegrationDeadLetterPortImpl.LIST_LIMIT). */
export const DEAD_LETTER_LIST_LIMIT = 200;

const STUCK_AFTER_MS = 60 * 60 * 1000;

const STATUS_ORDER: TenantHealthStatus[] = ["CRITICAL", "WARNING", "UNKNOWN", "OK"];

const WARNING_ISSUES: TenantHealthIssueType[] = ["REBUILD_STUCK", "RUN_STUCK"];

const toTime = (value?: string | null) => (value ? new Date(value).getTime() : 0);

const latestBy = <T extends {createdAt?: string | null}>(items: T[], keyOf: (item: T) => string | number) => {
    const latest = new Map<string | number, T>();
    items.forEach((item) => {
        const current = latest.get(keyOf(item));
        if (!current || toTime(item.createdAt) > toTime(current.createdAt)) {
            latest.set(keyOf(item), item);
        }
    });
    return Array.from(latest.values());
};

const isOverdue = (item: {createdAt?: string | null}, now: number) => (
    Boolean(item.createdAt) && now - toTime(item.createdAt) > STUCK_AFTER_MS
);

const resolveStatus = (issues: TenantHealthIssue[], failedChecks: TenantHealthCheck[]): TenantHealthStatus => {
    if (issues.some((issue) => !WARNING_ISSUES.includes(issue.type))) {
        return "CRITICAL";
    }
    if (issues.length) {
        return "WARNING";
    }
    return failedChecks.length ? "UNKNOWN" : "OK";
};

export const evaluateTenantHealth = (
    {deadLetterCount, jobs, runs}: TenantHealthSignals,
    now = Date.now(),
): TenantHealth => {
    const latestJobs = latestBy(jobs || [], (job) => job.readModelType);
    const latestRuns = latestBy(runs || [], (run) => run.departmentId);
    const counts: TenantHealthIssue[] = [
        {type: "DEAD_LETTERS", count: deadLetterCount || 0},
        {type: "REBUILD_FAILED", count: latestJobs.filter((job) => job.status === "FAILED").length},
        {type: "RUN_FAILED", count: latestRuns.filter((run) => run.status === "FAILED" || run.status === "ERROR").length},
        {type: "REBUILD_STUCK", count: latestJobs.filter((job) => isReadModelJobRunning(job) && isOverdue(job, now)).length},
        {
            type: "RUN_STUCK",
            count: latestRuns
                .filter((run) => (run.status === "PENDING" || run.status === "PROCESSING") && isOverdue(run, now))
                .length,
        },
    ];
    const issues = counts.filter((issue) => issue.count > 0);
    const failedChecks: TenantHealthCheck[] = [];
    if (deadLetterCount === null) {
        failedChecks.push("DEAD_LETTERS");
    }
    if (jobs === null) {
        failedChecks.push("REBUILDS");
    }
    if (runs === null) {
        failedChecks.push("RUNS");
    }
    return {status: resolveStatus(issues, failedChecks), issues, failedChecks};
};

export const summarizeDeadLetters = (deadLetters: DeadLetter[]) => {
    const counts = new Map<string, number>();
    let withoutTenant = 0;
    deadLetters.forEach((deadLetter) => {
        const tenantId = deadLetter.headers?.tenantId;
        if (tenantId) {
            counts.set(tenantId, (counts.get(tenantId) || 0) + 1);
        } else {
            withoutTenant += 1;
        }
    });
    const truncated = deadLetters.length >= DEAD_LETTER_LIST_LIMIT;
    return {
        withoutTenant,
        truncated,
        countFor: (tenantId: string): number | null => counts.get(tenantId) ?? (truncated ? null : 0),
    };
};

export const compareTenantHealth = (
    left: {name: string; status: TenantHealthStatus},
    right: {name: string; status: TenantHealthStatus},
) => (
    STATUS_ORDER.indexOf(left.status) - STATUS_ORDER.indexOf(right.status) || left.name.localeCompare(right.name)
);
