import pl from "../../../i18n/translate";
import {Feature, FEATURES} from "../../Operators/model/Operator";

export type FeatureLabel = {
    key: Feature;
    label: string;
    hint: string;
};

export const getFeatureLabels = (): FeatureLabel[] => FEATURES.map((key) => ({
    key,
    label: pl.superAdmin.features[key].label,
    hint: pl.superAdmin.features[key].hint,
}));
