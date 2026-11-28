import React from "react";
import {fireEvent, render, screen, waitFor} from "@testing-library/react";
import {switchActingDepartment} from "../../auth/AuthSession";
import DepartmentService from "../../hooks/DepartmentService";
import pl from "../../i18n/translate";
import NavbarDepartmentSwitcher from "./NavbarDepartmentSwitcher";

jest.mock("../../auth/AuthSession", () => ({switchActingDepartment: jest.fn()}));
jest.mock("../../hooks/DepartmentService", () => ({__esModule: true, default: {getAll: jest.fn()}}));

const departments = [
    {departmentId: 1, departmentCode: {value: "KT1"}, address: {city: "Katowice"}},
    {departmentId: 2, departmentCode: {value: "WAW"}, address: {city: "Warszawa"}},
];

describe("NavbarDepartmentSwitcher", () => {
    beforeEach(() => {
        (switchActingDepartment as jest.Mock).mockResolvedValue(undefined);
        (DepartmentService.getAll as jest.Mock).mockResolvedValue({data: departments});
    });

    it("switches the superadmin to another department", async () => {
        render(<NavbarDepartmentSwitcher departmentCode="KT1" homeDepartmentCode="KT1"/>);

        fireEvent.click(screen.getByRole("button", {name: `${pl.navigation.currentDepartment}: KT1`}));
        fireEvent.click(await screen.findByRole("button", {name: /^WAW/}));

        await waitFor(() => expect(switchActingDepartment).toHaveBeenCalledWith("WAW"));
    });

    it("filters departments by city", async () => {
        render(<NavbarDepartmentSwitcher departmentCode="KT1" homeDepartmentCode="KT1"/>);

        fireEvent.click(screen.getByRole("button", {name: `${pl.navigation.currentDepartment}: KT1`}));
        await screen.findByRole("button", {name: /^WAW/});
        fireEvent.change(screen.getByLabelText(pl.navigation.departmentSwitcher.search), {target: {value: "warsz"}});

        expect(screen.queryByRole("button", {name: /^KT1/})).not.toBeInTheDocument();
        expect(screen.getByRole("button", {name: /^WAW/})).toBeInTheDocument();
    });

    it("returns to the home department", async () => {
        render(<NavbarDepartmentSwitcher departmentCode="WAW" homeDepartmentCode="KT1"/>);

        fireEvent.click(screen.getByRole("button", {name: `${pl.navigation.actingDepartment}: WAW`}));
        fireEvent.click(screen.getByRole("button", {name: new RegExp(pl.navigation.departmentSwitcher.reset)}));

        await waitFor(() => expect(switchActingDepartment).toHaveBeenCalledWith(null));
    });
});
