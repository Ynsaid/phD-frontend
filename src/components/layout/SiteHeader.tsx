import { useLayoutEffect, useRef } from "react";
import { Search } from "lucide-react";
import { NavLink, useLocation } from "react-router";
import { useTranslation } from "react-i18next";
import GitHubStar from "./GitHubStar";
import { Button } from "@/components/ui/button";
import Container from "@/components/common/Container";
import Logo from "@/components/common/Logo";
import { useSearchDialog } from "@/components/search/SearchDialogProvider";
import { cn } from "@/lib/utils";

import LanguageSelect from "./LanguageSelect";
import MobileNav from "./MobileNav";
import ThemeToggle from "./ThemeToggle";
import { NAV_ITEMS } from "./nav-items";

const isMac =
  typeof navigator !== "undefined" &&
  /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);

function DesktopNav() {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const navRef = useRef<HTMLElement>(null);
  const bubbleRef = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    const nav = navRef.current;
    const bubble = bubbleRef.current;
    if (!nav || !bubble) return;

    const active = nav.querySelector<HTMLAnchorElement>(
      'a[aria-current="page"]',
    );

    if (!active) {
      bubble.hidden = true;
      return;
    }

    const updateBubble = () => {
      const { left, width } = active.getBoundingClientRect();
      const x = left - nav.getBoundingClientRect().left;

      bubble.style.transform = `translateX(${x}px)`;
      bubble.style.width = `${width}px`;
      bubble.hidden = width === 0;
    };

    updateBubble();

    // A change in any label can shift the active link.
    const observer = new ResizeObserver(updateBubble);
    observer.observe(nav);
    nav.querySelectorAll("a").forEach((link) => observer.observe(link));

    return () => observer.disconnect();
  }, [pathname, t]);

  return (
    <nav
      ref={navRef}
      aria-label={t("a11y.mainNav")}
      className="relative isolate ms-6 hidden lg:block"
    >
      <span
        ref={bubbleRef}
        hidden
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-0 -z-10 rounded-[10px] bg-primary/10 transition-[transform,width] duration-[450ms] ease-[cubic-bezier(0.34,1.4,0.64,1)] motion-reduce:transition-none"
      />

      <ul className="flex items-center gap-1">
        {NAV_ITEMS.map((item) => (
          <li key={item.to}>
            <NavLink
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                cn(
                  "flex h-9 items-center whitespace-nowrap rounded-full px-3 text-sm font-medium transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none",
                  isActive
                    ? "text-primary"
                    : "text-muted-foreground hover:bg-accent/50 hover:text-foreground",
                )
              }
            >
              {t(item.labelKey)}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}

export default function SiteHeader() {
  const { t } = useTranslation();
  const { openSearch } = useSearchDialog();

  return (
    <header className="sticky top-0 z-40 border-b bg-background/85 backdrop-blur-md supports-[backdrop-filter]:bg-background/75">
      <Container className="flex h-16 items-center gap-2">
        <Logo />
        <DesktopNav />

        <div className="ms-auto flex items-center gap-1">
          <button
            type="button"
            onClick={() => openSearch()}
            aria-keyshortcuts="Control+K Meta+K"
            className="me-1 hidden h-9 w-56 items-center gap-2 rounded-md border bg-muted/50 ps-3 pe-1.5 text-sm text-muted-foreground transition-colors hover:border-foreground/15 hover:bg-accent hover:text-foreground md:flex xl:w-72"
          >
            <Search className="size-4 shrink-0" aria-hidden="true" />

            <span className="flex-1 truncate text-start">
              {t("search.trigger")}
            </span>

            <kbd
              dir="ltr"
              className="rounded border bg-background px-1.5 py-0.5 font-sans text-[11px] font-medium text-muted-foreground"
            >
              {isMac ? "⌘ K" : "Ctrl K"}
            </kbd>
          </button>

          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="md:hidden"
            onClick={() => openSearch()}
            aria-label={t("search.open")}
          >
            <Search className="size-5" aria-hidden="true" />
          </Button>

          <GitHubStar />

          <LanguageSelect className="hidden sm:inline-flex" />

          <ThemeToggle className="hidden sm:inline-flex" />

          <MobileNav />
        </div>
      </Container>
    </header>
  );
}
