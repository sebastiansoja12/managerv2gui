import React from "react";
import {fireEvent, render, screen} from "@testing-library/react";
import Department from "../../../class/depots/Department";
import pl from "../../../i18n/translate";
import {Tenant, tenantToDraft} from "../../Tenants/model/Tenant";
import {User} from "../../Users/model/User";
import TenantWorkspace from "./TenantWorkspace";

jest.mock("./TenantOnboardingCard", () => () => null);
jest.mock("./TenantAdminActions", () => () => null);

const texts = pl.superAdmin.workspace;
const tenant = {tenantId: {value: 1}, companyName: "Manager", contactEmail: "a@a.pl", status: "ACTIVE"} as unknown as Tenant;
const users = [{userId: {value: 1}, firstName: "Jan", lastName: "Kowalski", username: "jkowalski", role: "ADMIN", departmentCode: "KT1"}] as unknown as User[];
const departments = [{departmentId: 1, departmentCode: {value: "KT1"}, address: {city: "Katowice"}}] as unknown as Department[];

const renderWorkspace = (onImpersonate = jest.fn(), draft = tenantToDraft(tenant)) => render(
    <TenantWorkspace
        featureLabels={[]}
        couriers={[]}
        departments={departments}
        draft={draft}
        loading={false}
        onAddCourier={jest.fn()}
        onAddDepartment={jest.fn()}
        onAddUser={jest.fn()}
        onChangeStatus={jest.fn()}
        onImpersonate={onImpersonate}
        onRefresh={jest.fn()}
        onResetDraft={jest.fn()}
        onSaveConfiguration={jest.fn()}
        onToggleFeature={jest.fn()}
        onUpdateDraft={jest.fn()}
        tenant={tenant}
        saving={false}
        users={users}
    />,
);

describe("TenantWorkspace", () => {
    it("groups sections in a side menu and switches between them", () => {
        renderWorkspace();

        expect(screen.getByText(texts.groups.structure)).toBeInTheDocument();
        expect(screen.getByText(texts.groups.administration)).toBeInTheDocument();
        expect(screen.getByRole("tab", {name: `${texts.usersTab} 1`})).toHaveAttribute("aria-selected", "true");
        expect(screen.getByText("Jan Kowalski")).toBeInTheDocument();

        fireEvent.click(screen.getByRole("tab", {name: `${texts.departmentsTab} 1`}));

        expect(screen.getByText("Katowice")).toBeInTheDocument();
        expect(screen.queryByText("Jan Kowalski")).not.toBeInTheDocument();
    });

    it("offers impersonation once, in the header", () => {
        const onImpersonate = jest.fn();
        renderWorkspace(onImpersonate);

        const buttons = screen.getAllByRole("button", {name: pl.superAdmin.impersonation.action});
        expect(buttons).toHaveLength(1);
        fireEvent.click(buttons[0]);
        expect(onImpersonate).toHaveBeenCalled();
    });

    it("shows the save bar and marks sections with unsaved tenant changes", () => {
        renderWorkspace(jest.fn(), {...tenantToDraft(tenant), companyName: "Manager Logistics"});

        expect(screen.getAllByRole("img", {name: pl.superAdmin.tenantData.unsaved})).toHaveLength(2);

        fireEvent.click(screen.getByRole("tab", {name: new RegExp(texts.dataTab)}));

        expect(screen.getByRole("region", {name: pl.superAdmin.tenantData.unsaved})).toBeInTheDocument();
        expect(screen.getByRole("button", {name: pl.superAdmin.tenantData.reset})).toBeEnabled();
    });
});
