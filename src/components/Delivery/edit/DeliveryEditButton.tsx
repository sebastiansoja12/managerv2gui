import React from "react";
import {Edit} from "components/ui/icons";
import pl from "../../../i18n/translate";

type DeliveryEditButtonProps = {
    label: string;
    text?: string;
    onClick: () => void;
};

function DeliveryEditButton({label, text = pl.common.edit, onClick}: DeliveryEditButtonProps) {
    return <button type="button" className="delivery-edit" aria-label={label} title={label} onClick={onClick}>
        <Edit/>{text}</button>;
}

export default DeliveryEditButton;
