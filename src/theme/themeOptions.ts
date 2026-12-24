import pl from "../i18n/translate";
import {AppTheme} from "./ThemeProvider";

export const themeOptions = (): Array<[AppTheme, string]> => [
    ["system", pl.common.themes.system],
    ["logistics-light", pl.common.themes.logisticsLight],
    ["pearl", pl.common.themes.pearl],
    ["sand", pl.common.themes.sand],
    ["nocturne", pl.common.themes.nocturne],
    ["dusk", pl.common.themes.dusk],
    ["high-contrast", pl.common.themes.highContrast],
    ["operations-dark", pl.common.themes.operationsDark],
    ["warehouse", pl.common.themes.warehouse],
    ["night-shift", pl.common.themes.nightShift],
    ["neon-dark", pl.common.themes.neonDark],
    ["cyberpunk", pl.common.themes.cyberpunk],
    ["terminal-green", pl.common.themes.terminalGreen],
    ["arctic-dark", pl.common.themes.arcticDark],
    ["graphite-red", pl.common.themes.graphiteRed],
    ["electric-blue", pl.common.themes.electricBlue],
    ["ultraviolet", pl.common.themes.ultraviolet],
    ["graphite-deep", pl.common.themes.graphiteDeep],
    ["acid-lime", pl.common.themes.acidLime],
    ["deep-ocean", pl.common.themes.deepOcean],
    ["aubergine", pl.common.themes.aubergine],
    ["midnight-blue", pl.common.themes.midnightBlue],
    ["carbon", pl.common.themes.carbon],
    ["courier-blue", pl.common.themes.courierBlue],
];
