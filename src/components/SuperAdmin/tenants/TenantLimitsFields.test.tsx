import {render, screen, within} from "@testing-library/react";
import React from "react";
import pl from "../../../i18n/translate";
import {createEmptyTenantDraft} from "../../Tenants/model/Tenant";
import TenantLimitsFields from "./TenantLimitsFields";

const fieldsOf = (title: string) => within(screen.getByRole("group", {name: new RegExp(title)}))
    .getAllByRole("spinbutton");

describe("TenantLimitsFields", () => {
    it("locks delivery times and leaves shipment limits editable", () => {
        render(<TenantLimitsFields draft={createEmptyTenantDraft("GEOAPIFY")} onUpdateDraft={jest.fn()} />);

        fieldsOf(pl.superAdmin.editor.deliveryTitle).forEach((input) => expect(input).toBeDisabled());
        fieldsOf(pl.superAdmin.editor.shipmentLimitsTitle).forEach((input) => expect(input).toBeEnabled());
        expect(screen.getAllByText(pl.globalConfiguration.comingSoon.label)).toHaveLength(1);
    });
});
