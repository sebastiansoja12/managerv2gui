import pl from "../../../i18n/translate";
import {TenantJobRun} from "./model/TenantOperations";

type TenantJobTexts = {label: string; description: string};

const jobTexts = () => pl.superAdmin.adminActions.jobs as Record<string, TenantJobTexts>;

export const tenantJobLabel = (jobType: string) => jobTexts()[jobType]?.label || jobType;

export const tenantJobDescription = (jobType: string) => jobTexts()[jobType]?.description || "";

export type TenantActionResult = {
    severity: "success" | "info" | "error";
    message: string;
};

export const describeTenantJobRun = (run: TenantJobRun): TenantActionResult => {
    const texts = pl.superAdmin.adminActions.results;
    const affected = String(run.affected);
    if (run.jobType === "COURIER_ASSIGNMENT_ORCHESTRATION") {
        return run.affected > 0
            ? {severity: "success", message: texts.orchestrated.replace("{affected}", affected).replace("{total}", String(run.total ?? 0))}
            : {severity: "info", message: texts.noDepartments};
    }
    if (run.jobType === "COURIER_ASSIGNMENT_RECOVERY") {
        return run.affected > 0
            ? {severity: "success", message: texts.recovered.replace("{affected}", affected)}
            : {severity: "info", message: texts.nothingToRecover};
    }
    return {
        severity: "success",
        message: texts.finished.replace("{job}", tenantJobLabel(run.jobType)).replace("{affected}", affected),
    };
};
