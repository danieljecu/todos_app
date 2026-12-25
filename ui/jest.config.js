/** @type {import('ts-jest/dist/types').InitialOptionsTsJest} */
module.exports = {
  preset: "ts-jest",
  testEnvironment: "node",
  // testEnvironment: "jsdom",
  // clearMocks: true,
  // globals: {
  //   "ts-jest": {
  //     tsconfig: "./tsconfig.jest.json",
  //   },
  // },
  // setupFilesAfterEnv: ["./jest.setup.ts"],

  // Resolves "services", "constants/navigation", ... like baseUrl in tsconfig.json
  modulePaths: ["<rootDir>/src"],
  setupFiles: ["<rootDir>/src/test/polyfills.js"],
  collectCoverageFrom: [
    "src/**/*.{tsx}",
    "!src/**/*.d.ts",
    "!<rootDir>/node_modules/",
  ],
  moduleNameMapper: {
    "\\.css$": "<rootDir>/src/test/style-mock.js",
    "^@assets(.*)$": "<rootDir>/src/assets$1",
    "^@components(.*)$": "<rootDir>/src/components$1",
    "^@constants(.*)$": "<rootDir>/src/constants$1",
    "^@enums(.*)$": "<rootDir>/src/enums$1",
    "^@contexts(.*)$": "<rootDir>/src/contexts$1",
    "^@interfaces(.*)$": "<rootDir>/src/interfaces$1",
    "^@pages(.*)$": "<rootDir>/src/pages$1",
    "^@services(.*)$": "<rootDir>/src/services$1",
    "^@styles(.*)$": "<rootDir>/src/styles$1",
    "^@utils(.*)$": "<rootDir>/src/utils$1",
    "^@test-utils(.*)$": "<rootDir>/src/test-utils$1",
  },
};
