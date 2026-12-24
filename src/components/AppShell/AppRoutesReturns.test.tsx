import React from "react";
import {render, screen} from "@testing-library/react";
import {MemoryRouter} from "react-router-dom";
import pl from "../../i18n/translate";
import AppRoutes from "./AppRoutes";
import {TenantCapabilitiesContext} from "./TenantCapabilitiesContext";

test.each(["/returns", "/returns/123"])("does not open %s when returns are unavailable", (path) => {
    render(
        <TenantCapabilitiesContext.Provider value={{returnsStatus: "unavailable"}}>
            <MemoryRouter initialEntries={[path]}>
                <AppRoutes operationalProfile="warehouse" />
            </MemoryRouter>
        </TenantCapabilitiesContext.Provider>,
    );

    expect(screen.getByText(pl.modules.placeholder.returnDisabledDescription)).toBeInTheDocument();
    expect(screen.queryByText(pl.returns.page.title)).not.toBeInTheDocument();
});
