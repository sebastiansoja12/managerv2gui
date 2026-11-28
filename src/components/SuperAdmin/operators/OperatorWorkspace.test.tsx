import React from "react";
import {fireEvent, render, screen} from "@testing-library/react";
import Department from "../../../class/depots/Department";
import pl from "../../../i18n/translate";
import {Operator, operatorToDraft} from "../../Operators/model/Operator";
import {User} from "../../Users/model/User";
import OperatorWorkspace from "./OperatorWorkspace";

jest.mock("./OperatorOnboardingCard", () => () => null);
jest.mock("./OperatorAdminActions", () => () => null);

const texts = pl.superAdmin.workspace;
const operator = {operatorId: {value: 1}, companyName: "Manager", contactEmail: "a@a.pl", status: "ACTIVE"} as unknown as Operator;
const users = [{userId: {value: 1}, firstName: "Jan", lastName: "Kowalski", username: "jkowalski", role: "ADMIN", departmentCode: "KT1"}] as unknown as User[];
const departments = [{departmentId: 1, departmentCode: {value: "KT1"}, address: {city: "Katowice"}}] as unknown as Department[];

const renderWorkspace = (onImpersonate = jest.fn(), draft = operatorToDraft(operator)) => render(
    <OperatorWorkspace
        capabilityLabels={[]}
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
        onToggleCapability={jest.fn()}
        onUpdateDraft={jest.fn()}
        operator={operator}
        saving={false}
        users={users}
    />,
);

describe("OperatorWorkspace", () => {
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

    it("shows the save bar and marks sections with unsaved operator changes", () => {
        renderWorkspace(jest.fn(), {...operatorToDraft(operator), companyName: "Manager Logistics"});

        expect(screen.getAllByRole("img", {name: pl.superAdmin.operatorData.unsaved})).toHaveLength(2);

        fireEvent.click(screen.getByRole("tab", {name: new RegExp(texts.dataTab)}));

        expect(screen.getByRole("region", {name: pl.superAdmin.operatorData.unsaved})).toBeInTheDocument();
        expect(screen.getByRole("button", {name: pl.superAdmin.operatorData.reset})).toBeEnabled();
    });
});
