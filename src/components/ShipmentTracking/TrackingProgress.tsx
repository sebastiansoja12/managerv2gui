import React from "react";
import pl from "../../i18n/translate";
import {TrackingStage, trackingStages} from "./model/trackingStage";

type TrackingProgressProps = {
    stage: TrackingStage;
};

function TrackingProgress({stage}: TrackingProgressProps) {
    const currentIndex = trackingStages.indexOf(stage);

    return (
        <ol className="m-0 grid list-none grid-cols-5 p-0">
            {trackingStages.map((name, index) => {
                const reached = index <= currentIndex;
                const current = index === currentIndex;
                return (
                    <li key={name} aria-current={current ? "step" : undefined}
                        className={`relative flex flex-col items-center gap-2 text-center text-[11px] leading-tight sm:text-sm ${current ? "font-bold text-foreground" : reached ? "text-foreground" : "text-muted-foreground"}`}>
                        {index > 0 ? (
                            <span aria-hidden="true" className={`absolute right-1/2 top-2 h-1 w-full ${reached ? "bg-primary" : "bg-border"}`}/>
                        ) : null}
                        <span aria-hidden="true"
                              className={`relative z-10 size-5 rounded-full border-4 border-solid ${current ? "border-primary bg-card" : reached ? "border-primary bg-primary" : "border-border bg-card"}`}/>
                        <span>{pl.shipmentTracking.stages[name]}</span>
                    </li>
                );
            })}
        </ol>
    );
}

export default TrackingProgress;
