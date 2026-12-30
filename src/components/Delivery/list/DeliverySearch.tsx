import React, {useEffect, useState} from "react";
import {Search} from "components/ui/icons";
import pl from "../../../i18n/translate";

const SEARCH_DELAY = 300;

type DeliverySearchProps = {
    value: string;
    onChange: (text: string) => void;
};

function DeliverySearch({value, onChange}: DeliverySearchProps) {
    const [text, setText] = useState(value);

    useEffect(() => {
        setText(value);
    }, [value]);

    useEffect(() => {
        if (value === text.trim()) {
            return undefined;
        }
        const timer = window.setTimeout(() => onChange(text.trim()), SEARCH_DELAY);
        return () => window.clearTimeout(timer);
    }, [onChange, text, value]);

    return (
        <label className="delivery-search">
            <Search/>
            <input type="search" value={text} aria-label={pl.deliveries.filters.text}
                   placeholder={pl.deliveries.filters.textPlaceholder}
                   onChange={(event) => setText(event.target.value)}/>
        </label>
    );
}

export default DeliverySearch;
