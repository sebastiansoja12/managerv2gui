import React from "react";
import {Chip} from "components/ui";
import pl from "../../i18n/translate";

function ComingSoonTag() {
    const {label, hint} = pl.globalConfiguration.comingSoon;
    return <Chip className="coming-soon-tag" label={label} size="small" title={hint} variant="outlined" />;
}

export default ComingSoonTag;
