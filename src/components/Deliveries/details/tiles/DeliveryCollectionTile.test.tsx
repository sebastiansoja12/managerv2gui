import React from "react";
import {render, screen} from "@testing-library/react";
import {CarrierDto} from "../../../Carriers/model/Carrier";
import {CourierDto} from "../../../Couriers/dto/CourierDto";
import {formatDeliveryDateTime} from "../../deliveryLabels";
import {Delivery, DeliveryCollection} from "../../model/Delivery";
import DeliveryCollectionTile from "./DeliveryCollectionTile";

const couriers = [
    {supplierId: 3, supplierCode: {value: "KUR-03"}, firstName: "Adam", lastName: "Nowak"},
    {supplierId: 4, supplierCode: {value: "KUR-04"}, firstName: "Ewa", lastName: "Kowalska"},
] as unknown as CourierDto[];

const collection: DeliveryCollection = {supplierId: "4", vehicleId: null, collectedAt: "2026-12-27T09:00:00"};

const renderTile = (supplierId: string | null, collectedBy?: DeliveryCollection | null) => render(
    <DeliveryCollectionTile delivery={{supplierId, collectedBy} as Delivery} couriers={couriers}
                            carriers={[] as CarrierDto[]}/>);

describe("DeliveryCollectionTile", () => {
    it("shows who collected the shipment and when", () => {
        renderTile("4", collection);

        expect(screen.getByRole("article", {name: "Odebrane przez"})).toBeInTheDocument();
        expect(screen.getByText("Ewa Kowalska (KUR-04)")).toBeInTheDocument();
        expect(screen.getByText(formatDeliveryDateTime(collection.collectedAt))).toBeInTheDocument();
        expect(screen.queryByText("Inny kurier niż przypisany")).not.toBeInTheDocument();
    });

    it("marks a shipment collected by another courier than the assigned one", () => {
        renderTile("3", collection);

        expect(screen.getByText("Ewa Kowalska (KUR-04)")).toBeInTheDocument();
        expect(screen.getByText("Inny kurier niż przypisany")).toBeInTheDocument();
    });

    it("does not mark the collection when no courier is assigned", () => {
        renderTile(null, collection);

        expect(screen.queryByText("Inny kurier niż przypisany")).not.toBeInTheDocument();
    });

    it.each([null, undefined])("says that no courier has collected the shipment yet", (collectedBy) => {
        renderTile("3", collectedBy);

        expect(screen.getByText("Żaden kurier nie odebrał jeszcze przesyłki")).toBeInTheDocument();
    });
});
