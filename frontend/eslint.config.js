// Configuration ESLint (format « flat config », ESLint 9).
// - @eslint/js : erreurs JavaScript courantes (variables et imports inutilises...)
// - react / react-hooks : bonnes pratiques React et regles des hooks
// - react-refresh : garde le rechargement a chaud de Vite fiable
// - jsx-a11y : accessibilite (consigne 3 de l'objectif 4)
// - eslint-config-prettier : desactive les regles de mise en forme, laissees a Prettier
import js from "@eslint/js";
import prettier from "eslint-config-prettier";
import jsxA11y from "eslint-plugin-jsx-a11y";
import react from "eslint-plugin-react";
import reactHooks from "eslint-plugin-react-hooks";
import reactRefresh from "eslint-plugin-react-refresh";
import globals from "globals";

export default [
  { ignores: ["dist", "coverage", "node_modules"] },
  js.configs.recommended,
  react.configs.flat.recommended,
  react.configs.flat["jsx-runtime"],
  jsxA11y.flatConfigs.recommended,
  {
    files: ["**/*.{js,jsx}"],
    languageOptions: {
      ecmaVersion: "latest",
      sourceType: "module",
      globals: { ...globals.browser },
      parserOptions: { ecmaFeatures: { jsx: true } },
    },
    settings: { react: { version: "18.3" } },
    plugins: { "react-hooks": reactHooks, "react-refresh": reactRefresh },
    rules: {
      ...reactHooks.configs.recommended.rules,
      // Les contextes exportent leur Provider et le hook d'acces (useAuth, useToast) :
      // motif React standard ; seul le rechargement a chaud de ces deux fichiers est complet.
      "react-refresh/only-export-components": [
        "warn",
        { allowConstantExport: true, allowExportNames: ["useAuth", "useToast"] },
      ],
      // `role` est aussi une prop de nos composants (<AppLayout role="student">) :
      // la regle ne doit s'appliquer qu'aux elements DOM.
      "jsx-a11y/aria-role": ["error", { ignoreNonDOM: true }],
      // Nos libelles contiennent du texte imbrique sur 3 niveaux (label > span > strong).
      "jsx-a11y/label-has-associated-control": ["error", { depth: 3 }],
      // Le projet n'utilise pas PropTypes : les props sont documentees dans le commentaire
      // d'en-tete de chaque composant reutilisable (choix « pas de surenchere »).
      "react/prop-types": "off",
      "no-unused-vars": ["error", { argsIgnorePattern: "^_", varsIgnorePattern: "^_" }],
    },
  },
  {
    // Tests et configuration : environnement Node (Vitest) en plus du navigateur.
    files: ["**/*.test.{js,jsx}", "src/test/**", "*.config.js"],
    languageOptions: { globals: { ...globals.node, ...globals.browser } },
  },
  prettier,
];
