import React from "react";
import {act, fireEvent, render, screen} from "@testing-library/react";
import {setAuthenticated, setUnauthenticated} from "../../auth/AuthState";
import {CurrentUserDto} from "../../auth/UserProfileDto";
import departmentService from "../../hooks/DepartmentService";
import pl from "../../i18n/translate";
import WarehouseMap from "./WarehouseMap";

jest.mock("../../hooks/DepartmentService", () => ({
    __esModule: true,
    default: {getAll: jest.fn()},
}));

jest.mock("../../api/errorMessage", () => ({
    getBackendErrorMessage: (_error: unknown, fallback: string) => fallback,
}));

jest.mock("./DepartmentMapWorkspace", () => ({
    __esModule: true,
    default: ({departmentId, departmentCode}: {departmentId: string; departmentCode: string}) => (
        <div>{`map ${departmentId} ${departmentCode}`}</div>
    ),
}));

const getAll = departmentService.getAll as jest.Mock;

const signIn = (departmentCode: string) => setAuthenticated({departmentCode} as CurrentUserDto);

describe("WarehouseMap", () => {
    beforeEach(() => {
        getAll.mockReset();
        getAll.mockResolvedValue({data: [
            {departmentId: 1, departmentCode: {value: "KT1"}},
            {departmentId: 2, departmentCode: {value: "WA1"}},
        ]});
        signIn("WA1");
    });

    afterEach(() => act(() => setUnauthenticated()));

    it("opens the map of the user's department", async () => {
        render(<WarehouseMap />);

        expect(await screen.findByText("map 2 WA1")).toBeInTheDocument();
    });

    it("follows the acting department", async () => {
        render(<WarehouseMap />);
        await screen.findByText("map 2 WA1");

        act(() => signIn("KT1"));

        expect(await screen.findByText("map 1 KT1")).toBeInTheDocument();
        expect(screen.queryByText("map 2 WA1")).not.toBeInTheDocument();
    });

    it("reports a department that is not available", async () => {
        signIn("XX9");
        render(<WarehouseMap />);

        expect(await screen.findByText(pl.departmentMap.warehouse.notFound.replace("{code}", "XX9"))).toBeInTheDocument();
    });

    it("loads the map again after a failure", async () => {
        getAll.mockRejectedValueOnce(new Error());
        render(<WarehouseMap />);

        expect(await screen.findByText(pl.departmentMap.warehouse.loadError)).toBeInTheDocument();
        fireEvent.click(screen.getByRole("button", {name: pl.common.refresh}));

        expect(await screen.findByText("map 2 WA1")).toBeInTheDocument();
    });
});
