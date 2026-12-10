export const SHIPPER_SPLIT_VIEW_QUERY = "(min-width: 834px)";

// Tokens for the Shipper surface from the root DESIGN.md.
export const SHIPPER_THEME = [
  "[--shipper-primary:#0066cc] [--shipper-focus:#0071e3] [--shipper-ink:#1d1d1f] [--shipper-muted:#333333]",
  "[--shipper-hairline:#e0e0e0] [--shipper-canvas:#fff] [--shipper-parchment:#f5f5f7]",
  "[--shipper-text-font:'SF_Pro_Text',system-ui,-apple-system,sans-serif]",
  "[--shipper-display-font:'SF_Pro_Display',system-ui,-apple-system,sans-serif]",
  "[--shipper-subnav-height:52px] [--shipper-header-height:calc(44px+var(--shipper-subnav-height))]",
  "min-h-dvh bg-(--shipper-parchment) font-[family-name:var(--shipper-text-font)] text-[17px] leading-[1.47] tracking-[-0.374px] text-(color:--shipper-ink)",
  "[&_:where(:focus-visible)]:outline-2 [&_:where(:focus-visible)]:outline-offset-2 [&_:where(:focus-visible)]:outline-(--shipper-focus)",
  "[&_button:active:not(:disabled)]:scale-95",
].join(" ");
