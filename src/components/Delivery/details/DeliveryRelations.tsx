import React from "react";
import {Link} from "react-router-dom";
import {Alert} from "components/ui";
import {AccountTree} from "components/ui/icons";
import pl from "../../../i18n/translate";
import {deliveryPath, deliveryRelationLabel, formatDeliveryDateTime} from "../deliveryLabels";
import {DeliveryRelation} from "../model/Delivery";
import DeliverySection from "./DeliverySection";

type DeliveryRelationsProps = {
    deliveryId: string;
    relations: DeliveryRelation[];
    error: string | null;
};

function DeliveryRelations({deliveryId, relations, error}: DeliveryRelationsProps) {
    if (!error && relations.length === 0) {
        return null;
    }

    return (
        <DeliverySection wide icon={AccountTree} title={pl.deliveries.details.relatedTitle}>
            {error ? <Alert severity="error">{error}</Alert> : (
                <ul className="delivery-related">
                    {relations.map((relation) => {
                        const relatedId = relation.earlierDeliveryId === deliveryId
                            ? relation.laterDeliveryId
                            : relation.earlierDeliveryId;
                        return (
                            <li key={`${relation.type}-${relatedId}`}>
                                <span>{deliveryRelationLabel(relation, deliveryId)}</span>
                                <Link to={deliveryPath(relatedId)}>{relatedId}</Link>
                                <small>{formatDeliveryDateTime(relation.createdAt)}</small>
                            </li>
                        );
                    })}
                </ul>
            )}
        </DeliverySection>
    );
}

export default DeliveryRelations;
