/* Règles à coller dans Firebase : le code famille (20 caractères ou plus) sert de clé */
export const FB_RULES =
  '{\n  "rules": {\n    "familles": {\n      "$famille": {\n        ".read": "$famille.length >= 20",\n        ".write": "$famille.length >= 20"\n      }\n    }\n  }\n}';
