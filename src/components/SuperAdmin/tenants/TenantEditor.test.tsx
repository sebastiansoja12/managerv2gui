import "@testing-library/jest-dom";
import {fireEvent, render, screen} from "@testing-library/react";
import React from "react";
import {createEmptyTenantDraft} from "../../Tenants/model/Tenant";
import TenantEditor from "./TenantEditor";

const renderCreateEditor = () => render(
    <TenantEditor
        createMode
        draft={createEmptyTenantDraft("GEOAPIFY")}
        geocodingProviders={[{
            provider: "GEOAPIFY",
            url: "https://example.test",
            activeFields: ["API_KEY"],
            providerApis: ["GEOCODING_API"],
        }]}
        onCreate={jest.fn()}
        onSave={jest.fn()}
        onToggleFeature={jest.fn()}
        onToggleStatus={jest.fn()}
        onUpdateDraft={jest.fn()}
        saving={false}
    />,
);

describe("TenantEditor create wizard", () => {
    it("shows tenant data, configuration and department in separate tabs", () => {
        renderCreateEditor();

        expect(screen.getByLabelText("Nazwa firmy")).toBeVisible();
        expect(screen.getByRole("combobox", {name: "Dostawca geokodowania", hidden: true})).not.toBeVisible();
        expect(screen.getByLabelText("Kod oddziału")).not.toBeVisible();

        fireEvent.click(screen.getByRole("tab", {name: /Konfiguracja/}));
        expect(screen.getByRole("combobox", {name: "Dostawca geokodowania", hidden: true})).toBeVisible();
        expect(screen.getByLabelText("Nazwa firmy")).not.toBeVisible();

        fireEvent.click(screen.getByRole("tab", {name: /Pierwszy oddział/}));
        expect(screen.getByLabelText("Kod oddziału")).toBeVisible();
        expect(screen.getByRole("combobox", {name: "Dostawca geokodowania", hidden: true})).not.toBeVisible();
    });

    it("blocks moving forward until the current step is complete", () => {
        renderCreateEditor();

        expect(screen.getByRole("button", {name: /Dalej/})).toBeDisabled();
    });
});
