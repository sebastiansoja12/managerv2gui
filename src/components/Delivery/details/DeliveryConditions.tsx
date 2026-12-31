import React from "react";
import {FactCheckOutlined} from "components/ui/icons";
import pl from "../../../i18n/translate";
import DeliveryEditButton from "../edit/DeliveryEditButton";
import {Delivery} from "../model/Delivery";
import DeliveryFacts from "./DeliveryFacts";
import DeliverySection from "./DeliverySection";

function DeliveryConditions({delivery: {conditions}, onEdit}: {delivery: Delivery; onEdit?: () => void}) {
    const labels = pl.deliveries.details;
    return (
        <DeliverySection icon={FactCheckOutlined} title={pl.deliveryOverview.conditionsTitle}
                         aside={onEdit && <DeliveryEditButton label={pl.deliveryOverview.edit.conditions}
                                                              onClick={onEdit}/>}>
            <DeliveryFacts items={[
                [labels.signatureRequiredLabel, conditions?.signatureRequired ? labels.yes : labels.no],
            ]}/>
            {conditions?.instructions && <p className="delivery-note">
                <span>{labels.instructionsLabel}</span>{conditions.instructions}</p>}
        </DeliverySection>
    );
}

export default DeliveryConditions;
