import React from "react";

type DeliverySectionProps = {
    icon: React.ElementType;
    title: string;
    aside?: React.ReactNode;
    wide?: boolean;
    children: React.ReactNode;
};

function DeliverySection({icon: Icon, title, aside, wide, children}: DeliverySectionProps) {
    return (
        <section className="delivery-box" data-wide={wide} aria-label={title}>
            <div className="delivery-box-top">
                <span className="delivery-symbol"><Icon/></span>
                <h2>{title}</h2>
                {aside}
            </div>
            {children}
        </section>
    );
}

export default DeliverySection;
