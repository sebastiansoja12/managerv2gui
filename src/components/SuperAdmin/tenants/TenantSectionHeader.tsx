import React from "react";

type TenantSectionHeaderProps = {
    title: string;
    subtitle?: React.ReactNode;
    actions?: React.ReactNode;
};

function TenantSectionHeader({title, subtitle, actions}: TenantSectionHeaderProps) {
    return (
        <header className="super-admin-section-header">
            <div>
                <h3>{title}</h3>
                {subtitle ? <p>{subtitle}</p> : null}
            </div>
            {actions ? <div className="super-admin-section-header-actions">{actions}</div> : null}
        </header>
    );
}

export default TenantSectionHeader;
