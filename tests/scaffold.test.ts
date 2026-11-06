import { test, expect } from "vitest";
import pkg from "../package.json";
test("Windows installer and portable targets are configured", () => {
  expect(pkg.build.win.target).toEqual(["nsis", "portable"]);
  expect(pkg.version).toBe("1.0.0");
});
