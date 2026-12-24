import React from "react";
import {render, screen, within} from "@testing-library/react";
import pl from "../../i18n/translate";
import TrackingHistory from "./TrackingHistory";

describe("TrackingHistory", () => {
    it("lists the events with the city, newest first", () => {
        render(<TrackingHistory events={[
            {status: "COLLECTED", occurredAt: "2026-12-22T16:05:00", city: "Gdańsk"},
            {status: "ACCEPTED", occurredAt: "2026-12-23T21:40:00", city: "Katowice"},
        ]}/>);

        const [newest, oldest] = screen.getAllByRole("listitem");
        expect(within(newest).getByText(pl.shipmentTracking.events.ACCEPTED)).toBeInTheDocument();
        expect(within(newest).getByText("Katowice")).toBeInTheDocument();
        expect(within(newest).getByText(/21:40/)).toBeInTheDocument();
        expect(within(oldest).getByText("Gdańsk")).toBeInTheDocument();
    });
});
