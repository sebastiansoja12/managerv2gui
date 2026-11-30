export const deliveryTargetPath = (target: {targetType: string; targetId: string; trackingNumber?: string | null}) => {
    if (target.trackingNumber) {
        return `/shipments/tracking/${encodeURIComponent(target.trackingNumber)}/edit`;
    }
    return target.targetType === "PALLET" ? `/pallets/by-id/${encodeURIComponent(target.targetId)}` : null;
};
