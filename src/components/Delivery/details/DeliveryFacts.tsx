import React from "react";

export type DeliveryFact = [label: string, value: React.ReactNode];

function DeliveryFacts({items}: {items: DeliveryFact[]}) {
    return (
        <dl className="delivery-facts">
            {items.filter(([, value]) => value).map(([label, value]) =>
                <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
        </dl>
    );
}

export default DeliveryFacts;
