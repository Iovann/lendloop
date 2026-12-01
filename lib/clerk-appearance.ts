export const clerkAppearance = {
  variables: {
    colorPrimary: "#f05a28",
    colorPrimaryForeground: "#ffffff",
    colorBackground: "#f8f9f7",
    colorForeground: "#16201d",
    colorBorder: "#cfd6d1",
    colorInput: "#f1f3f0",
    colorInputForeground: "#16201d",
    colorMuted: "#e4e8e4",
    colorMutedForeground: "#5b6862",
    colorDanger: "#b3452c",
    colorRing: "#f05a28",
    colorShadow: "transparent",
    borderRadius: "0.125rem",
    fontFamily: "var(--font-plex-sans), sans-serif",
    fontFamilyButtons: "var(--font-plex-mono), monospace",
    fontFamilyMono: "var(--font-plex-mono), monospace",
    fontSize: "0.875rem",
    fontWeight: { normal: 400, medium: 500, semibold: 600, bold: 700 },
    spacing: "0.75rem",
  },
  elements: {
    cardBox: "shadow-none! w-full!",
    card: "border-border! bg-card! shadow-none! rounded-sm!",
    cardHeader: "px-8! pt-8! pb-2!",
    cardContent: "px-8! pb-8!",
    footer: "bg-card! border-t! border-border!",
    headerTitle: "font-heading! text-4xl! font-bold! uppercase! tracking-tight!",
    headerSubtitle:
      "mb-2! font-mono! text-xs! uppercase! tracking-widest! text-muted-foreground!",
    formFieldLabel:
      "font-mono! text-[10px]! uppercase! tracking-widest! font-medium!",
    formFieldInput:
      "rounded-sm! border-border! bg-background! font-sans! min-h-11! focus-visible:ring-2! focus-visible:ring-ring/50!",
    otpCodeFieldInput:
      "rounded-sm! border-border! bg-background! font-mono! min-h-11! focus-visible:ring-2! focus-visible:ring-ring/50!",
    formResendCodeLink: "font-mono! text-xs! uppercase! tracking-wide! text-signal!",
    formFieldErrorText: "font-mono! text-xs! text-destructive!",
    formButtonPrimary:
      "rounded-sm! bg-signal! text-white! font-mono! uppercase! tracking-widest! min-h-11! transition-transform! duration-200! active:scale-[0.97]!",
    footerActionText: "font-mono! text-xs! text-muted-foreground!",
    footerActionLink: "font-mono! text-xs! uppercase! tracking-wide! text-signal!",
    dividerLine: "bg-border!",
    dividerText:
      "font-mono! text-[10px]! uppercase! tracking-widest! text-muted-foreground!",
    socialButtonsBlockButton:
      "rounded-sm! border-border! bg-background! min-h-11! font-mono! text-xs! uppercase! tracking-wide!",
    identityPreviewText: "font-mono! text-xs!",
  },
};
