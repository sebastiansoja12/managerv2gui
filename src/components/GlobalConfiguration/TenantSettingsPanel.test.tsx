import React from "react";
import {fireEvent, render, screen, waitFor} from "@testing-library/react";
import pl from "../../i18n/translate";
import TenantSettingsPanel, {TenantSettingGroup} from "./TenantSettingsPanel";

type SampleConfiguration = {
    alerts: boolean;
    alertAfterHours: number;
    replyTo: string;
    color: string;
    weekend: boolean;
};

const defaults: SampleConfiguration = {
    alerts: true,
    alertAfterHours: 24,
    replyTo: "",
    color: "#1E88E5",
    weekend: false,
};

const groups: TenantSettingGroup[] = [
    {
        key: "alerting",
        fields: [
            {key: "alerts", kind: "boolean"},
            {key: "alertAfterHours", kind: "number", min: 1, disabledWhen: (values) => !values.alerts},
        ],
    },
    {
        key: "look",
        fields: [
            {key: "replyTo", kind: "text", inputType: "email", maxLength: 50},
            {key: "color", kind: "color"},
            {key: "weekend", kind: "boolean"},
        ],
    },
];

const labels = {
    groups: {
        alerting: {title: "Alerting", description: "When to alert"},
        look: {title: "Look", description: "How it looks"},
    },
    fields: {
        alerts: {label: "Alerts", hint: "Alerts hint"},
        alertAfterHours: {label: "Alert after", hint: "Alert after hint"},
        replyTo: {label: "Reply to", hint: "Reply to hint"},
        color: {label: "Color", hint: "Color hint"},
        weekend: {label: "Weekend", hint: "Weekend hint"},
    },
};

const {validation} = pl.globalConfiguration.tenantSettings;
const {comingSoon} = pl.globalConfiguration;

const renderPanel = async (
    props: {
        notEnforced?: Array<keyof SampleConfiguration> | "ALL";
        validate?: (configuration: SampleConfiguration) => string | null;
    } = {},
) => {
    const load = jest.fn(async () => defaults);
    const save = jest.fn(async (configuration: SampleConfiguration) => configuration);
    render(
        <TenantSettingsPanel<SampleConfiguration>
            defaults={defaults}
            groups={groups}
            labels={labels}
            load={load}
            save={save}
            {...props}
        />,
    );
    await waitFor(() => expect(screen.queryByText(pl.globalConfiguration.tenantSettings.loading))
        .not.toBeInTheDocument());
    return {save};
};

const saveButton = () => screen.getByRole("button", {name: pl.common.saveChanges});

describe("TenantSettingsPanel", () => {
    it("saves the whole configuration after a change", async () => {
        const {save} = await renderPanel();
        expect(saveButton()).toBeDisabled();

        fireEvent.click(screen.getByRole("checkbox", {name: "Weekend"}));
        fireEvent.click(saveButton());

        await waitFor(() => expect(save).toHaveBeenCalledWith({...defaults, weekend: true}));
        expect(await screen.findByText(pl.globalConfiguration.tenantSettings.saved)).toBeInTheDocument();
    });

    it("blocks saving of invalid values", async () => {
        await renderPanel();

        fireEvent.change(screen.getByRole("spinbutton", {name: "Alert after"}), {target: {value: "0"}});
        fireEvent.change(screen.getByRole("textbox", {name: "Reply to"}), {target: {value: "not-an-email"}});
        fireEvent.change(screen.getByRole("textbox", {name: "Color"}), {target: {value: "blue"}});

        expect(screen.getByText(validation.min.replace("{min}", "1"))).toBeInTheDocument();
        expect(screen.getByText(validation.email)).toBeInTheDocument();
        expect(screen.getByText(validation.color)).toBeInTheDocument();
        expect(saveButton()).toBeDisabled();
    });

    it("blocks saving when the configuration as a whole is invalid", async () => {
        await renderPanel({validate: (configuration) => configuration.weekend ? "Weekend is not possible" : null});

        fireEvent.click(screen.getByRole("checkbox", {name: "Weekend"}));

        expect(screen.getByText("Weekend is not possible")).toBeInTheDocument();
        expect(saveButton()).toBeDisabled();
    });

    it("disables a field that depends on a switched off setting", async () => {
        await renderPanel();

        fireEvent.click(screen.getByRole("checkbox", {name: "Alerts"}));

        expect(screen.getByRole("spinbutton", {name: "Alert after"})).toBeDisabled();
    });

    it("locks and tags only the settings the system does not use yet", async () => {
        const {save} = await renderPanel({notEnforced: ["replyTo", "weekend"]});

        expect(screen.getByRole("textbox", {name: "Reply to"})).toBeDisabled();
        expect(screen.getByRole("checkbox", {name: "Weekend"})).toBeDisabled();
        expect(screen.getByRole("textbox", {name: "Color"})).toBeEnabled();
        expect(screen.getAllByText(comingSoon.label)).toHaveLength(2);

        fireEvent.click(screen.getByRole("checkbox", {name: "Alerts"}));
        fireEvent.click(saveButton());
        await waitFor(() => expect(save).toHaveBeenCalledWith({...defaults, alerts: false}));
    });

    it("tags a group once when none of its settings is used", async () => {
        await renderPanel({notEnforced: ["alerts", "alertAfterHours"]});

        expect(screen.getAllByText(comingSoon.label)).toHaveLength(1);
        expect(screen.getByRole("checkbox", {name: "Alerts"})).toBeDisabled();
        expect(screen.queryByText(comingSoon.sectionNote)).not.toBeInTheDocument();
    });

    it("explains a section that is not used at all and offers no saving", async () => {
        await renderPanel({notEnforced: "ALL"});

        expect(screen.getByText(comingSoon.sectionNote)).toBeInTheDocument();
        expect(screen.queryByRole("button", {name: pl.common.saveChanges})).not.toBeInTheDocument();
        screen.getAllByRole("checkbox").forEach((checkbox) => expect(checkbox).toBeDisabled());
        screen.getAllByRole("textbox").forEach((textbox) => expect(textbox).toBeDisabled());
    });
});
