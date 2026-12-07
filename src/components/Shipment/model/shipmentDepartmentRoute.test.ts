import Department from "../../../class/depots/Department";
import {buildDepartmentRouteProgress, DepartmentRouteInput} from "./shipmentDepartmentRoute";

const department = (departmentId: number, code: string): Department => ({
    departmentId,
    departmentCode: {value: code},
    address: {city: "", street: "", postalCode: "", countryCode: "PL"},
    taxId: "",
    telephoneNumber: "",
    openingHours: "",
    email: "",
    departmentType: "BRANCH",
    status: "ACTIVE",
    createdAt: "",
    updatedAt: "",
});

const departments = [department(1, "KT1"), department(2, "SRT"), department(3, "WAW")];

const input = (overrides: Partial<DepartmentRouteInput>): DepartmentRouteInput => ({
    plannedDepartments: [
        {departmentId: "1", departmentCode: "KT1", departmentType: "BRANCH"},
        {departmentId: "2", departmentCode: "SRT", departmentType: "SORTING_FACILITY"},
        {departmentId: "3", departmentCode: "WAW", departmentType: "BRANCH"},
    ],
    departments,
    currentDepartmentId: null,
    originDepartmentId: "1",
    visitedDepartmentCodes: [],
    viewerDepartmentCode: null,
    ...overrides,
});

describe("buildDepartmentRouteProgress", () => {
    it("marks stops relative to the current department and resolves where the shipment came from", () => {
        const progress = buildDepartmentRouteProgress(input({
            currentDepartmentId: "2",
            visitedDepartmentCodes: ["KT1", "KT1", "SRT"],
            viewerDepartmentCode: "SRT",
        }));

        expect(progress.stops.map((stop) => stop.state)).toEqual(["passed", "current", "upcoming"]);
        expect(progress.currentDepartmentCode).toBe("SRT");
        expect(progress.arrivedFromCode).toBe("KT1");
        expect(progress.nextDepartmentCode).toBe("WAW");
        expect(progress.awaitingInViewerDepartment).toBe(false);
        expect(progress.originDepartmentCode).toBe("KT1");
        expect(progress.contactDepartmentCode).toBe("KT1");
    });

    it("offers the origin department as contact even when the shipment came through another one", () => {
        const progress = buildDepartmentRouteProgress(input({
            currentDepartmentId: "3",
            visitedDepartmentCodes: ["KT1", "SRT", "WAW"],
        }));

        expect(progress.arrivedFromCode).toBe("SRT");
        expect(progress.contactDepartmentCode).toBe("KT1");
    });

    it("tells a later department on the route which department should send the shipment", () => {
        const progress = buildDepartmentRouteProgress(input({
            currentDepartmentId: "1",
            visitedDepartmentCodes: ["KT1"],
            viewerDepartmentCode: "WAW",
        }));

        expect(progress.awaitingInViewerDepartment).toBe(true);
        expect(progress.expectedFromCode).toBe("SRT");
        expect(progress.contactDepartmentCode).toBe("SRT");
        expect(progress.arrivedFromCode).toBeNull();
    });

    it("prefers the scanned history over the plan for the department the shipment came from", () => {
        const progress = buildDepartmentRouteProgress(input({
            currentDepartmentId: "3",
            visitedDepartmentCodes: ["KT1", "WAW"],
        }));

        expect(progress.arrivedFromCode).toBe("KT1");
        expect(progress.stops.map((stop) => stop.state)).toEqual(["passed", "passed", "current"]);
    });

    it("falls back to the previous planned department when no history is available", () => {
        const progress = buildDepartmentRouteProgress(input({currentDepartmentId: "3"}));

        expect(progress.arrivedFromCode).toBe("SRT");
    });

    it("flags a shipment whose current department is not on the planned route", () => {
        const progress = buildDepartmentRouteProgress(input({
            departments: [...departments, department(4, "GDA")],
            currentDepartmentId: "4",
            visitedDepartmentCodes: ["KT1", "GDA"],
            viewerDepartmentCode: "WAW",
        }));

        expect(progress.offRoute).toBe(true);
        expect(progress.stops.map((stop) => stop.state)).toEqual(["passed", "upcoming", "upcoming"]);
        expect(progress.awaitingInViewerDepartment).toBe(false);
        expect(progress.arrivedFromCode).toBe("KT1");
    });
});
