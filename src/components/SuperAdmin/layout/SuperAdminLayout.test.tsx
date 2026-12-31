import React from "react";
import {fireEvent, render, screen} from "@testing-library/react";
import pl from "../../../i18n/translate";
import SuperAdminLayout from "./SuperAdminLayout";

jest.mock("../system/FeatureMatrixPanel", () => () => null);
jest.mock("../system/DeadLettersPanel", () => () => <p>dead letters</p>);
jest.mock("../system/TenantHealthPanel", () => ({onOpenTenant, onOpenDeadLetters}: {
    onOpenTenant: (tenantId: string, section?: string) => void;
    onOpenDeadLetters: () => void;
}) => (
    <>
        <button onClick={() => onOpenTenant("2", "readModels")} type="button">open tenant</button>
        <button onClick={onOpenDeadLetters} type="button">open dead letters</button>
    </>
));

const openTenantHealth = () => {
    fireEvent.click(screen.getByRole("button", {name: pl.superAdmin.nav.tenantHealth}));
};

describe("SuperAdminLayout", () => {
    test("returns to the tenants area when a tenant is opened from the health overview", () => {
        const onOpenTenant = jest.fn();
        render(<SuperAdminLayout onCreate={jest.fn()} onOpenTenant={onOpenTenant}><p>tenants area</p></SuperAdminLayout>);

        openTenantHealth();
        expect(screen.queryByText("tenants area")).not.toBeInTheDocument();
        fireEvent.click(screen.getByRole("button", {name: "open tenant"}));

        expect(onOpenTenant).toHaveBeenCalledWith("2", "readModels");
        expect(screen.getByText("tenants area")).toBeInTheDocument();
    });

    test("shows the title of the open area in the page header", () => {
        render(<SuperAdminLayout onCreate={jest.fn()}><p>tenants area</p></SuperAdminLayout>);
        expect(screen.getByRole("heading", {level: 1})).toHaveTextContent(pl.superAdmin.layout.title);

        openTenantHealth();

        expect(screen.getByRole("heading", {level: 1})).toHaveTextContent(pl.superAdmin.tenantHealth.title);
    });

    test("switches from the health overview to the failed events tab", () => {
        render(<SuperAdminLayout onCreate={jest.fn()}><p>tenants area</p></SuperAdminLayout>);

        openTenantHealth();
        fireEvent.click(screen.getByRole("button", {name: "open dead letters"}));

        expect(screen.getByText("dead letters")).toBeInTheDocument();

        fireEvent.click(screen.getByRole("button", {name: pl.superAdmin.nav.tenants}));
        fireEvent.click(screen.getByRole("button", {name: pl.superAdmin.nav.features}));
        expect(screen.getByRole("tab", {name: pl.superAdmin.system.tabs.features})).toHaveAttribute("aria-selected", "true");
    });
});
