/** @type {import('jest').Config} */
const config = {
  testEnvironment: "node",
  transform: {},
  testMatch: ["**/src/__tests__/**/*.test.js"],
  testTimeout: 30000,
};

export default config;
