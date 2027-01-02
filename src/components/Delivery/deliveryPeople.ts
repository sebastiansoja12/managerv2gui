import pl from "../../i18n/translate";
import {isSystemUser} from "../../utils/systemUser";
import {CourierDto} from "../Couriers/dto/CourierDto";
import {User} from "../Users/model/User";

// Supplier ids are random 63-bit numbers, so the HTTP client keeps them as strings to avoid losing precision.
export const courierSupplierId = (courier: CourierDto): string | null => {
    const supplierId = courier.supplierId;
    if (supplierId === null || supplierId === undefined) {
        return null;
    }
    const value = typeof supplierId === "object" ? supplierId.value : supplierId;
    return value === null || value === undefined ? null : String(value);
};

export const courierName = (courier: CourierDto) =>
    `${courier.firstName} ${courier.lastName} (${courier.supplierCode.value})`;

export const findCourier = (couriers: CourierDto[], supplierId?: string | null) => supplierId
    ? couriers.find((candidate) => courierSupplierId(candidate) === supplierId) || null
    : null;

// Shows the user's login; falls back to the raw id while users load or when the user is unknown.
export const userLabel = (users: User[], userId?: string | null) => {
    if (isSystemUser(userId)) {
        return pl.common.systemUser;
    }
    if (!userId) {
        return pl.common.dash;
    }
    return users.find((user) => String(user.userId?.value) === String(userId))?.username || userId;
};

// Shows the courier's supplier code; falls back to the raw id when the courier is unknown.
export const courierCodeLabel = (couriers: CourierDto[], supplierId?: string | null) => {
    if (!supplierId) {
        return pl.common.dash;
    }
    return findCourier(couriers, supplierId)?.supplierCode?.value || supplierId;
};
