import {useEffect, useState} from "react";
import PickupPointService from "../../../hooks/PickupPointService";
import {PickupPointDetails} from "../../PickupPoints/model/PickupPoint";
import {Delivery} from "../model/Delivery";

const pickupPointIds = (delivery: Delivery) => Array.from(new Set([
    delivery.origin.pickupPointId,
    delivery.destination.pickupPointId,
    ...delivery.steps.map((step) => step.location?.pickupPointId),
].filter((id): id is string => Boolean(id))));

// Names are a convenience: a point that cannot be loaded is shown by its id.
export const usePickupPoints = (delivery: Delivery | null) => {
    const [pickupPoints, setPickupPoints] = useState<Record<string, PickupPointDetails>>({});

    useEffect(() => {
        let active = true;
        Promise.all((delivery ? pickupPointIds(delivery) : []).map((id) => PickupPointService.getById(id)
            .then((response): Array<[string, PickupPointDetails]> => [[id, response.data]])
            .catch(() => [])))
            .then((points) => active && setPickupPoints(Object.fromEntries(points.flat())));
        return () => {active = false;};
    }, [delivery]);

    return pickupPoints;
};
