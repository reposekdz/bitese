---
name: Bitese Branding
description: App branding — name, logo, colors
---

## App Name
"Bitese" — formerly "RedOrrange". All files updated via sed.

## Logo
WhatsApp-style message bubble SVG (inline, no external file needed):
```
<svg fill="currentColor" viewBox="0 0 24 24">
  <path d="M12 2C6.48 2 2 6.48 2 12c0 1.54.36 3 .97 4.29L2 22l5.71-.97..."/>
  ...
</svg>
```
Used in LoginPage.js and SignupPage.js inside a green rounded circle.

## Colors
Primary: `#008069` (WhatsApp dark green) for the header bar in MainNavigation
Accent: `#25D366` (WhatsApp green) for buttons and indicators

## Why
App was originally "RedOrrange" — bulk renamed. "RO" hardcoded initials in login/signup were replaced with the SVG icon.
