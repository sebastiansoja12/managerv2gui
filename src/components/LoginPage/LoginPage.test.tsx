import React from "react";
import {fireEvent, render, screen} from "@testing-library/react";
import {MemoryRouter} from "react-router-dom";
import LoginPage from "./LoginPage";
import pl from "../../i18n/translate";
import {AppThemeProvider} from "../../theme/ThemeProvider";

jest.mock("../../hooks/AuthService", () => ({__esModule: true, default: {login: jest.fn()}}));
jest.mock("../../auth/AuthSession", () => ({authenticateCurrentUser: jest.fn()}));

const renderPage = () => render(<AppThemeProvider><MemoryRouter><LoginPage/></MemoryRouter></AppThemeProvider>);

describe("LoginPage", () => {
    beforeEach(() => window.localStorage.clear());

    it("lets the user change the theme before signing in", () => {
        renderPage();
        expect(screen.queryByRole("menu")).not.toBeInTheDocument();

        fireEvent.click(screen.getByRole("button", {name: pl.login.changeTheme}));
        const pearl = screen.getByRole("menuitemradio", {name: pl.common.themes.pearl});
        expect(pearl.querySelector("[data-theme-preview]")).toHaveAttribute("data-theme-preview", "pearl");
        fireEvent.click(pearl);

        expect(document.documentElement.dataset.theme).toBe("pearl");
        expect(screen.getByRole("menuitemradio", {name: pl.common.themes.pearl})).toHaveAttribute("aria-checked", "true");

        fireEvent.keyDown(screen.getByRole("menu"), {key: "Escape"});
        expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    });

    it("leads clients to the tracking, shipment edit and return request pages", () => {
        renderPage();

        expect(screen.getByText(pl.login.clientSection)).toBeInTheDocument();
        expect(screen.getByRole("link", {name: pl.shipmentTracking.page.title})).toHaveAttribute("href", "/track");
        expect(screen.getByRole("link", {name: pl.shipmentEdit.page.title})).toHaveAttribute("href", "/shipment-edit");
        expect(screen.getByRole("link", {name: pl.returnRequest.page.title})).toHaveAttribute("href", "/return-request");
    });
});
