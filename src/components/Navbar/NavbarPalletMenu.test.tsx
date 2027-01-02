import React from "react";
import {fireEvent, render, screen, within} from "@testing-library/react";
import {MemoryRouter} from "react-router-dom";
import pl from "../../i18n/translate";
import {AppThemeProvider} from "../../theme/ThemeProvider";
import Navbar from "./Navbar";

const renderNavbar = (onOpenTab = jest.fn()) => render(
    <MemoryRouter>
        <AppThemeProvider>
            <Navbar
                activePath="/"
                language="pl"
                onLanguageChange={jest.fn()}
                onOpenTab={onOpenTab}
                onOperationalProfileChange={jest.fn()}
                operationalProfile="warehouse"
            />
        </AppThemeProvider>
    </MemoryRouter>
);

describe("Navbar warehouse menu", () => {
    it("expands pallet submenu on hover and opens selected pallet screen", () => {
        const onOpenTab = jest.fn();
        renderNavbar(onOpenTab);

        fireEvent.click(screen.getByRole("button", {name: pl.navigation.warehouse}));
        const warehouseMenu = screen.getByRole("navigation", {name: pl.navigation.warehouse});
        fireEvent.mouseEnter(within(warehouseMenu).getByRole("button", {name: pl.navigation.pallets}));
        fireEvent.click(within(warehouseMenu).getByRole("button", {name: pl.navigation.palletList}));

        expect(onOpenTab).toHaveBeenCalledWith(expect.objectContaining({path: "/pallets"}));
    });

    it("opens the warehouse map directly from the warehouse menu", () => {
        const onOpenTab = jest.fn();
        renderNavbar(onOpenTab);

        fireEvent.click(screen.getByRole("button", {name: pl.navigation.warehouse}));
        const warehouseMenu = screen.getByRole("navigation", {name: pl.navigation.warehouse});
        fireEvent.click(within(warehouseMenu).getByRole("button", {name: pl.navigation.warehouseMap}));

        expect(onOpenTab).toHaveBeenCalledWith({label: pl.navigation.warehouseMap, path: "/warehouse-map"});
    });

    it("shows shipments group first with existing shipment screens", () => {
        renderNavbar();

        fireEvent.click(screen.getByRole("button", {name: pl.navigation.warehouse}));
        const warehouseMenu = screen.getByRole("navigation", {name: pl.navigation.warehouse});

        expect(within(warehouseMenu).getByRole("button", {name: pl.navigation.shipments})).toHaveAttribute("aria-expanded", "true");
        expect(within(warehouseMenu).getByRole("button", {name: pl.navigation.shipmentList})).toBeInTheDocument();
        expect(within(warehouseMenu).queryByRole("button", {name: pl.navigation.palletScanner})).not.toBeInTheDocument();
    });

    it("opens the delivery list and the create delivery window", () => {
        const onOpenTab = jest.fn();
        renderNavbar(onOpenTab);
        const openDeliveryItem = (label: string) => {
            fireEvent.click(screen.getByRole("button", {name: pl.navigation.warehouse}));
            const warehouseMenu = screen.getByRole("navigation", {name: pl.navigation.warehouse});
            fireEvent.mouseEnter(within(warehouseMenu).getByRole("button", {name: pl.navigation.deliveries}));
            fireEvent.click(within(warehouseMenu).getByRole("button", {name: label}));
        };

        openDeliveryItem(pl.navigation.allDeliveries);
        expect(onOpenTab).toHaveBeenCalledWith({label: pl.navigation.allDeliveries, path: "/deliveries"});

        openDeliveryItem(pl.navigation.courierIntakes);
        expect(onOpenTab).toHaveBeenCalledWith({label: pl.navigation.courierIntakes, path: "/deliveries/intakes"});

        openDeliveryItem(pl.deliveries.create.title);
        expect(within(screen.getByRole("dialog")).getByText(pl.deliveries.create.kind.RETURN.title))
            .toBeInTheDocument();
        expect(onOpenTab).toHaveBeenCalledTimes(2);
    });

    it("lists each shipment screen once", () => {
        renderNavbar();

        fireEvent.click(screen.getByRole("button", {name: pl.navigation.warehouse}));
        const shipmentMenu = screen.getByRole("group", {name: pl.navigation.shipments});

        expect(within(shipmentMenu).getAllByRole("button", {name: pl.navigation.shipmentCreate})).toHaveLength(1);
        expect(within(shipmentMenu).queryByRole("button", {name: pl.home.tiles.shipmentDetails.title})).not.toBeInTheDocument();
    });

    it("opens create pallet dialog with empty and from-shipments options", () => {
        const onOpenTab = jest.fn();
        renderNavbar(onOpenTab);

        fireEvent.click(screen.getByRole("button", {name: pl.navigation.warehouse}));
        const warehouseMenu = screen.getByRole("navigation", {name: pl.navigation.warehouse});
        fireEvent.mouseEnter(within(warehouseMenu).getByRole("button", {name: pl.navigation.pallets}));
        fireEvent.click(within(warehouseMenu).getByRole("button", {name: pl.navigation.palletCreate}));

        const dialog = screen.getByRole("dialog");
        expect(within(dialog).getByText(pl.pallets.createOptions.empty.title)).toBeInTheDocument();
        fireEvent.click(within(dialog).getByText(pl.pallets.createOptions.fromShipments.title));

        expect(onOpenTab).toHaveBeenCalledWith({
            label: pl.pallets.createFromShipments.title,
            path: "/pallets/create-from-shipments",
        });
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });

    it("lists pallet screens in the main navigation panel", () => {
        renderNavbar();

        fireEvent.click(screen.getByRole("button", {name: pl.navigation.mainAriaLabel}));

        expect(screen.getByRole("button", {name: pl.navigation.palletCreate})).toBeInTheDocument();
        expect(screen.getByRole("button", {name: pl.navigation.palletList})).toBeInTheDocument();
    });
});
