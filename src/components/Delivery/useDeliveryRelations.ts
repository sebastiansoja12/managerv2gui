import {useEffect, useState} from "react";
import {getBackendErrorMessage} from "../../api/errorMessage";
import DeliveryService from "../../hooks/DeliveryService";
import pl from "../../i18n/translate";
import {DeliveryRelation} from "./model/Delivery";

export const useDeliveryRelations = (deliveryId?: string) => {
    const [relations, setRelations] = useState<DeliveryRelation[]>([]);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        let active = true;
        setRelations([]);
        setError(null);
        if (deliveryId) {
            DeliveryService.getRelations(deliveryId)
                .then((response) => active && setRelations(response.data))
                .catch((loadError) =>
                    active && setError(getBackendErrorMessage(loadError, pl.deliveries.details.relatedError)));
        }
        return () => {active = false;};
    }, [deliveryId]);

    return {relations, error};
};
