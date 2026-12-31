import {DepartmentAssignmentRun} from "../../tenants/model/TenantOperations";
import {ReadModelRebuildJob} from "../../tenants/model/TenantAdministration";
import {TenantSubscription} from "../../../Subscription/model/Subscription";
import {DeadLetter} from "./SystemStatus";
import {
    compareTenantHealth,
    DEAD_LETTER_LIST_LIMIT,
    evaluateTenantHealth,
    summarizeDeadLetters,
} from "./TenantHealth";

const NOW = new Date("2026-12-31T12:00:00Z").getTime();

const deadLetter = (headers: Record<string, string>): DeadLetter => ({
    id: {value: "1"},
    originalTopic: "shipment.events",
    consumerGroup: "returns",
    headers,
    attempts: 4,
    failedAt: "2026-12-31T11:00:00Z",
    status: "NEW",
});

const job = (values: Partial<ReadModelRebuildJob>): ReadModelRebuildJob => ({
    jobId: "job",
    readModelType: "SHIPMENT",
    status: "COMPLETED",
    dateFrom: "2026-12-01",
    dateTo: "2026-12-31",
    createdAt: "2026-12-31T08:00:00Z",
    ...values,
});

const run = (values: Partial<DepartmentAssignmentRun>): DepartmentAssignmentRun => ({
    runId: "run",
    departmentId: 1,
    windowFrom: "2026-12-31T07:00:00Z",
    windowTo: "2026-12-31T08:00:00Z",
    backlogFrom: "2026-12-30T08:00:00Z",
    status: "COMPLETED",
    retries: 0,
    discovered: 0,
    eligible: 0,
    assigned: 0,
    noCourier: 0,
    skippedNotAtDepartment: 0,
    skippedConcurrent: 0,
    batches: 0,
    createdAt: "2026-12-31T08:00:00Z",
    updatedAt: "2026-12-31T08:00:00Z",
    ...values,
});

const subscription = (values: Partial<TenantSubscription> = {}): TenantSubscription => ({
    tenantId: {value: 1},
    plan: "BASIC",
    startDate: "2026-01-01",
    endDate: "2027-12-31",
    status: "ACTIVE",
    ...values,
});

const healthy = {deadLetterCount: 0, jobs: [job({})], runs: [run({})], subscription: subscription()};

describe("evaluateTenantHealth", () => {
    test("reports OK when every check loaded and found nothing", () => {
        expect(evaluateTenantHealth(healthy, NOW)).toEqual({status: "OK", issues: [], failedChecks: []});
        expect(evaluateTenantHealth({...healthy, jobs: [], runs: []}, NOW).status).toBe("OK");
    });

    test("reports CRITICAL for unresolved dead letters", () => {
        expect(evaluateTenantHealth({...healthy, deadLetterCount: 2}, NOW)).toEqual({
            status: "CRITICAL",
            issues: [{type: "DEAD_LETTERS", count: 2}],
            failedChecks: [],
        });
    });

    test("judges a read model by its latest rebuild only", () => {
        const failed = job({jobId: "old", status: "FAILED", createdAt: "2026-12-30T08:00:00Z"});

        expect(evaluateTenantHealth({...healthy, jobs: [failed, job({})]}, NOW).status).toBe("OK");
        expect(evaluateTenantHealth({...healthy, jobs: [failed, job({readModelType: "RETURN"})]}, NOW)).toMatchObject({
            status: "CRITICAL",
            issues: [{type: "REBUILD_FAILED", count: 1}],
        });
    });

    test("judges a department by its latest courier assignment run only", () => {
        const failed = run({runId: "old", status: "FAILED", createdAt: "2026-12-30T08:00:00Z"});

        expect(evaluateTenantHealth({...healthy, runs: [run({}), failed]}, NOW).status).toBe("OK");
        expect(evaluateTenantHealth({
            ...healthy,
            runs: [run({status: "FAILED"}), run({departmentId: 2, status: "ERROR"})],
        }, NOW)).toMatchObject({status: "CRITICAL", issues: [{type: "RUN_FAILED", count: 2}]});
    });

    test("warns about a rebuild or a run unfinished for more than an hour", () => {
        const overAnHour = "2026-12-31T10:59:59Z";
        const anHour = "2026-12-31T11:00:00Z";

        expect(evaluateTenantHealth({...healthy, jobs: [job({status: "RUNNING", createdAt: overAnHour})]}, NOW))
            .toMatchObject({status: "WARNING", issues: [{type: "REBUILD_STUCK", count: 1}]});
        expect(evaluateTenantHealth({...healthy, runs: [run({status: "PROCESSING", createdAt: overAnHour})]}, NOW))
            .toMatchObject({status: "WARNING", issues: [{type: "RUN_STUCK", count: 1}]});
        expect(evaluateTenantHealth({
            ...healthy,
            jobs: [job({status: "PENDING", createdAt: anHour})],
            runs: [run({status: "PENDING", createdAt: anHour})],
        }, NOW).status).toBe("OK");
    });

    test("never reports OK when a check could not be loaded, but keeps a found problem on top", () => {
        expect(evaluateTenantHealth({...healthy, jobs: null}, NOW)).toEqual({
            status: "UNKNOWN",
            issues: [],
            failedChecks: ["REBUILDS"],
        });
        expect(evaluateTenantHealth({deadLetterCount: null, jobs: [job({status: "FAILED"})], runs: null, subscription: null}, NOW)).toEqual({
            status: "CRITICAL",
            issues: [{type: "REBUILD_FAILED", count: 1}],
            failedChecks: ["DEAD_LETTERS", "RUNS", "SUBSCRIPTION"],
        });
    });

    test("reports CRITICAL when the subscription blocks the tenant", () => {
        expect(evaluateTenantHealth({...healthy, subscription: "NONE"}, NOW)).toMatchObject({
            status: "CRITICAL",
            issues: [{type: "SUBSCRIPTION_MISSING", count: 1}],
        });
        expect(evaluateTenantHealth({
            ...healthy,
            subscription: subscription({status: "EXPIRED", endDate: "2026-12-30"}),
        }, NOW)).toMatchObject({
            status: "CRITICAL",
            issues: [{type: "SUBSCRIPTION_EXPIRED", count: 1, date: "2026-12-30"}],
        });
    });

    test("warns about a subscription that has not started or ends within 14 days", () => {
        expect(evaluateTenantHealth({
            ...healthy,
            subscription: subscription({status: "NOT_STARTED", startDate: "2027-01-05"}),
        }, NOW)).toMatchObject({
            status: "WARNING",
            issues: [{type: "SUBSCRIPTION_NOT_STARTED", count: 1, date: "2027-01-05"}],
        });
        expect(evaluateTenantHealth({...healthy, subscription: subscription({endDate: "2027-01-14"})}, NOW)).toMatchObject({
            status: "WARNING",
            issues: [{type: "SUBSCRIPTION_ENDING", count: 1, date: "2027-01-14"}],
        });
        expect(evaluateTenantHealth({...healthy, subscription: subscription({endDate: "2027-01-15"})}, NOW).status).toBe("OK");
    });

    test("ignores the subscription of a tenant that was switched off", () => {
        expect(evaluateTenantHealth({...healthy, subscription: "NOT_APPLICABLE"}, NOW).status).toBe("OK");
    });
});

describe("summarizeDeadLetters", () => {
    test("counts dead letters per tenant and those without a tenant", () => {
        const summary = summarizeDeadLetters([
            deadLetter({tenantId: "1"}), deadLetter({tenantId: "1"}), deadLetter({tenantId: "2"}), deadLetter({}),
        ]);

        expect(summary.countFor("1")).toBe(2);
        expect(summary.countFor("2")).toBe(1);
        expect(summary.countFor("3")).toBe(0);
        expect(summary.withoutTenant).toBe(1);
        expect(summary.truncated).toBe(false);
    });

    test("does not claim zero for a tenant missing from a list cut at the limit", () => {
        const summary = summarizeDeadLetters(Array.from({length: DEAD_LETTER_LIST_LIMIT}, () => deadLetter({tenantId: "1"})));

        expect(summary.truncated).toBe(true);
        expect(summary.countFor("1")).toBe(DEAD_LETTER_LIST_LIMIT);
        expect(summary.countFor("2")).toBeNull();
    });
});

test("orders tenants from the most severe, then by name", () => {
    const rows = [
        {name: "Delta", status: "OK" as const},
        {name: "Beta", status: "UNKNOWN" as const},
        {name: "Zeta", status: "CRITICAL" as const},
        {name: "Gamma", status: "WARNING" as const},
        {name: "Alfa", status: "CRITICAL" as const},
    ];

    expect([...rows].sort(compareTenantHealth).map((row) => row.name)).toEqual(["Alfa", "Zeta", "Gamma", "Beta", "Delta"]);
});
