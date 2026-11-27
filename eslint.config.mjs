import js from "@eslint/js";
import globals from "globals";

/** Globales que Foundry VTT v13 (y el sistema de juego) exponen en el navegador. */
const foundryGlobals = {
  foundry: "readonly",
  game: "readonly",
  ui: "readonly",
  canvas: "readonly",
  CONFIG: "readonly",
  CONST: "readonly",
  Hooks: "readonly",
  Handlebars: "readonly",
  PIXI: "readonly",
  ProseMirror: "readonly",
  fromUuid: "readonly",
  fromUuidSync: "readonly",
  getDocumentClass: "readonly",
  // Clases de documento expuestas como globales (siguen existiendo en v13)
  Actor: "readonly",
  Item: "readonly",
  ChatMessage: "readonly",
  Combat: "readonly",
  JournalEntry: "readonly",
  Macro: "readonly",
  Roll: "readonly",
  RollTable: "readonly",
  Scene: "readonly",
  User: "readonly",
  // capa:shadowdark
  // Sistema Shadowdark
  shadowdark: "readonly",
  // /capa:shadowdark
};

export default [
  {
    ignores: [
      "node_modules/**",
      "packs/**",
      "build/**",
      ".foundry-src/**",
      ".*-src/**",
      "referencia/**",
      "fuentes/**",
      // capa:aventura
      "__MATERIAL__/**",
      // /capa:aventura
    ],
  },
  js.configs.recommended,
  {
    files: ["scripts/**/*.mjs"],
    languageOptions: {
      ecmaVersion: "latest",
      sourceType: "module",
      globals: { ...globals.browser, ...foundryGlobals },
    },
    rules: {
      "no-unused-vars": ["warn", { argsIgnorePattern: "^_", varsIgnorePattern: "^_" }],
      eqeqeq: ["error", "smart"],
      "no-var": "error",
      "prefer-const": "warn",
      "no-implicit-globals": "error",
      "require-await": "warn",
      "no-async-promise-executor": "error",
      "no-promise-executor-return": "error",
      // jQuery está desaconsejado en v13: los hooks de render pasan HTMLElement
      "no-restricted-globals": [
        "error",
        { name: "$", message: "Usa la API del DOM; en v13 los hooks reciben HTMLElement." },
        { name: "jQuery", message: "Usa la API del DOM; en v13 los hooks reciben HTMLElement." },
      ],
    },
  },
  {
    files: ["tools/**/*.mjs", "*.config.mjs"],
    languageOptions: {
      ecmaVersion: "latest",
      sourceType: "module",
      globals: globals.node,
    },
  },
];
