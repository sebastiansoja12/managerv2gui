import React from "react";
import {MenuItem, TextField} from "components/ui";
import {ChevronRight} from "components/ui/icons";
import pl from "../../../i18n/translate";
import {deliveryPageSizes} from "./deliveryListModel";

type DeliveryPagerProps = {
    page: number;
    pageSize: number;
    hasNext: boolean;
    loading: boolean;
    onPage: (page: number) => void;
    onPageSize: (pageSize: number) => void;
};

function DeliveryPager({page, pageSize, hasNext, loading, onPage, onPageSize}: DeliveryPagerProps) {
    return (
        <footer className="delivery-pager">
            <TextField select size="small" aria-label={pl.deliveries.filters.pageSize}
                       title={pl.deliveries.filters.pageSize} value={String(pageSize)}
                       onChange={(event: React.ChangeEvent<HTMLSelectElement>) => {
                           onPageSize(Number(event.target.value));
                           onPage(0);
                       }}>
                {deliveryPageSizes.map((size) =>
                    <MenuItem key={size} value={String(size)}>{size}</MenuItem>)}
            </TextField>
            <span>{pl.deliveries.page.replace("{page}", String(page + 1))}</span>
            <button type="button" className="is-previous" aria-label={pl.deliveries.previous}
                    disabled={loading || page === 0} onClick={() => onPage(page - 1)}><ChevronRight/></button>
            <button type="button" aria-label={pl.deliveries.next} disabled={loading || !hasNext}
                    onClick={() => onPage(page + 1)}><ChevronRight/></button>
        </footer>
    );
}

export default DeliveryPager;
