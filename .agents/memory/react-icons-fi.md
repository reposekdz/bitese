---
name: react-icons/fi missing icons
description: Which icons exist vs don't exist in react-icons/fi v4.12 — prevents import errors
---

FiMessageCircle — DOES NOT EXIST. Use FiMessageSquare instead.
FiLock — EXISTS (confirmed working).
FiArchive, FiBarChart2, FiRadio, FiSlash, FiCheckCircle — all exist.

**Why:** FiMessageCircle was used in ChatWindow causing a runtime import warning; had to replace with FiMessageSquare.

**How to apply:** Before adding any new fi icon, check https://react-icons.github.io/react-icons/icons/fi/ or just test by grepping existing uses.
