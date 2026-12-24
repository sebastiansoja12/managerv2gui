import React, {useRef, useState} from "react";
import {IconButton, Menu, MenuItem} from "components/ui";
import {CheckCircleOutline, Palette} from "components/ui/icons";
import pl from "../../i18n/translate";
import {AppTheme, resolveTheme, useAppTheme} from "../../theme/ThemeProvider";
import {themeOptions} from "../../theme/themeOptions";

function ThemeSwatch({theme}: {theme: AppTheme}) {
    return (
        <span aria-hidden="true" data-theme-preview={resolveTheme(theme)}
              className="size-5 shrink-0 rounded border border-solid border-[var(--border-strong)] [background:linear-gradient(135deg,var(--background)_50%,var(--primary)_50%)]"/>
    );
}

function ThemeSwitcher() {
    const {theme, setTheme} = useAppTheme();
    const [open, setOpen] = useState(false);
    const anchor = useRef<HTMLDivElement>(null);

    const closeOnEscape = (event: React.KeyboardEvent) => {
        if (event.key === "Escape") {
            setOpen(false);
            anchor.current?.querySelector("button")?.focus();
        }
    };

    return (
        <div ref={anchor} className="fixed right-4 top-4 z-10" onKeyDown={closeOnEscape}>
            <IconButton aria-expanded={open} aria-haspopup="menu" aria-label={pl.login.changeTheme}
                        className="border-border bg-card" title={pl.login.changeTheme}
                        onClick={() => setOpen((current) => !current)}>
                <Palette/>
            </IconButton>
            <Menu anchorEl={anchor.current} aria-label={pl.login.changeTheme} open={open}
                  sx={{left: "auto", right: 16, maxHeight: "calc(100dvh - 5rem)"}} onClose={() => setOpen(false)}>
                {themeOptions().map(([value, label]) => (
                    <MenuItem key={value} aria-checked={theme === value} role="menuitemradio"
                              onClick={() => setTheme(value)}>
                        <ThemeSwatch theme={value}/>
                        <span className="flex-1">{label}</span>
                        {theme === value ? <CheckCircleOutline className="text-primary" fontSize="small"/> : null}
                    </MenuItem>
                ))}
            </Menu>
        </div>
    );
}

export default ThemeSwitcher;
