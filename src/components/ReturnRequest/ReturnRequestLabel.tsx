import React, {useEffect, useRef} from "react";
import JsBarcode from "jsbarcode";
import pl from "../../i18n/translate";
import {ClientReturnCreated} from "./dto/ReturnRequest";

interface ReturnRequestLabelProps {
    operatorName: string;
    created: ClientReturnCreated;
}

function ReturnRequestLabel({operatorName, created}: ReturnRequestLabelProps) {
    const barcode = useRef<SVGSVGElement>(null);
    const translations = pl.returnRequest.label;
    const returnTrackingNumber = created.returnTrackingNumber.value;

    useEffect(() => {
        if (barcode.current) {
            JsBarcode(barcode.current, returnTrackingNumber, {format: "CODE128", displayValue: true, height: 72});
        }
    }, [returnTrackingNumber]);

    return (
        <section aria-label={translations.title} className="return-request-label">
            <header>
                <strong>{operatorName}</strong>
                <span>{translations.title}</span>
            </header>
            <svg ref={barcode} role="img" aria-label={returnTrackingNumber}/>
            <dl>
                <dt>{translations.returnToken}</dt>
                <dd><code>{created.returnToken}</code></dd>
                <dt>{translations.originalTrackingNumber}</dt>
                <dd>{created.originalTrackingNumber.value}</dd>
            </dl>
        </section>
    );
}

export default ReturnRequestLabel;
