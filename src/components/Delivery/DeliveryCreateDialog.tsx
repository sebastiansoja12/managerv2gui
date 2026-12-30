import React, {useState} from "react";
import {createPortal} from "react-dom";
import {Button, Dialog, DialogActions, DialogContent, DialogContentText, DialogTitle} from "components/ui";
import {AccountTree, Add, ChevronRight, Route, Undo} from "components/ui/icons";
import pl from "../../i18n/translate";
import DeliveryCreateForm from "./create/DeliveryCreateForm";
import {DeliveryKind, deliveryKinds} from "./model/Delivery";
import "../Pallets/styles/pallets.css";
import "./styles/delivery-overview.css";

type DeliveryCreateDialogProps = {
    onClose: () => void;
    onCreated: (deliveryId: string) => void;
};

const kindIcons = {NEW: Add, RETURN: Undo, REDIRECT: Route, SPLIT: AccountTree};

function DeliveryCreateDialog({onClose, onCreated}: DeliveryCreateDialogProps) {
    const [kind, setKind] = useState<DeliveryKind | null>(null);
    const labels = pl.deliveryOverview.create;

    // A click outside must not discard a form that is being filled in.
    return createPortal(
        <Dialog open aria-label={labels.title} onClose={() => !kind && onClose()}>
            <DialogTitle>{kind ? `${labels.title}: ${labels.kind[kind].title}` : labels.title}</DialogTitle>
            {kind ? <DeliveryCreateForm kind={kind} onBack={() => setKind(null)} onCreated={onCreated}/> : <>
                <DialogContent>
                    <DialogContentText>{labels.subtitle}</DialogContentText>
                    <div className="pallet-create-options">
                        {deliveryKinds.map((option) => {
                            const Icon = kindIcons[option];
                            return (
                                <button key={option} className="pallet-create-option" type="button"
                                        onClick={() => setKind(option)}>
                                    <span className="pallet-create-option-icon"><Icon/></span>
                                    <span className="pallet-create-option-text">
                                        <strong>{labels.kind[option].title}</strong>
                                        <small>{labels.kind[option].description}</small>
                                    </span>
                                    <ChevronRight fontSize="small"/>
                                </button>
                            );
                        })}
                    </div>
                </DialogContent>
                <DialogActions>
                    <Button variant="outlined" onClick={onClose}>{pl.common.cancel}</Button>
                </DialogActions>
            </>}
        </Dialog>,
        document.body,
    );
}

export default DeliveryCreateDialog;
