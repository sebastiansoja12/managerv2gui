import Department from "../../../class/depots/Department";
import {ShipmentRouteDepartment} from "../../ShipmentRoute/model/ShipmentRoute";

export type DepartmentRouteStopState = "passed" | "current" | "upcoming";

export type DepartmentRouteStop = {
    departmentCode: string;
    departmentType: string;
    department: Department | null;
    state: DepartmentRouteStopState;
};

export type DepartmentRouteProgress = {
    stops: DepartmentRouteStop[];
    currentDepartmentCode: string | null;
    arrivedFromCode: string | null;
    nextDepartmentCode: string | null;
    awaitingInViewerDepartment: boolean;
    expectedFromCode: string | null;
    originDepartmentCode: string | null;
    contactDepartmentCode: string | null;
    offRoute: boolean;
};

export type DepartmentRouteInput = {
    plannedDepartments: ShipmentRouteDepartment[];
    departments: Department[];
    currentDepartmentId: string | null;
    originDepartmentId: string | null;
    visitedDepartmentCodes: string[];
    viewerDepartmentCode: string | null;
};

const codeOf = (department: Department) => department.departmentCode?.value || "";

const codeById = (departments: Department[], departmentId: string | null) => {
    const department = departmentId
        ? departments.find((candidate) => String(candidate.departmentId) === departmentId)
        : undefined;
    return department ? codeOf(department) || null : null;
};

const resolveCurrentCode = (input: DepartmentRouteInput) => {
    const currentCode = codeById(input.departments, input.currentDepartmentId);
    if (currentCode) {
        return currentCode;
    }
    return input.visitedDepartmentCodes[input.visitedDepartmentCodes.length - 1] || null;
};

const stopState = (index: number, currentIndex: number, code: string, visited: Set<string>): DepartmentRouteStopState => {
    if (currentIndex >= 0) {
        if (index < currentIndex) {
            return "passed";
        }
        return index === currentIndex ? "current" : "upcoming";
    }
    return visited.has(code) ? "passed" : "upcoming";
};

const lastDifferentVisited = (visitedCodes: string[], currentCode: string | null) => {
    let index = visitedCodes.length - 1;
    while (index >= 0 && visitedCodes[index] === currentCode) {
        index--;
    }
    return index >= 0 ? visitedCodes[index] : null;
};

export const buildDepartmentRouteProgress = (input: DepartmentRouteInput): DepartmentRouteProgress => {
    const planCodes = input.plannedDepartments.map((department) => department.departmentCode);
    const currentCode = resolveCurrentCode(input);
    const currentIndex = currentCode ? planCodes.indexOf(currentCode) : -1;
    const visited = new Set(input.visitedDepartmentCodes);
    const stops = input.plannedDepartments.map((routeDepartment, index) => ({
        departmentCode: routeDepartment.departmentCode,
        departmentType: routeDepartment.departmentType,
        department: input.departments.find((department) => codeOf(department) === routeDepartment.departmentCode)
            || null,
        state: stopState(index, currentIndex, routeDepartment.departmentCode, visited),
    }));

    const arrivedFromCode = lastDifferentVisited(input.visitedDepartmentCodes, currentCode)
        || (currentIndex > 0 ? planCodes[currentIndex - 1] : null);
    const nextDepartmentCode = currentIndex >= 0 && currentIndex < planCodes.length - 1
        ? planCodes[currentIndex + 1]
        : null;
    const viewerIndex = input.viewerDepartmentCode ? planCodes.indexOf(input.viewerDepartmentCode) : -1;
    const awaitingInViewerDepartment = viewerIndex > 0 && currentIndex >= 0 && viewerIndex > currentIndex;
    const expectedFromCode = awaitingInViewerDepartment ? planCodes[viewerIndex - 1] : null;
    const originDepartmentCode = codeById(input.departments, input.originDepartmentId);

    return {
        stops,
        currentDepartmentCode: currentCode,
        arrivedFromCode,
        nextDepartmentCode,
        awaitingInViewerDepartment,
        expectedFromCode,
        originDepartmentCode,
        contactDepartmentCode: awaitingInViewerDepartment ? expectedFromCode : originDepartmentCode,
        offRoute: Boolean(currentCode) && currentIndex < 0 && planCodes.length > 0,
    };
};
