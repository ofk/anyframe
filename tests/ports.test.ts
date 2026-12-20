import { it, expect } from "vitest";
import { ports } from "../scripts/ports";
it("各作業のポートを分離する", () => {
  expect(ports("0")).toEqual([28400, 28401, 28402, 28403]);
  expect(ports("9")[3]).toBe(28439);
  for (const bad of ["10", "-1", "", undefined])
    expect(() => ports(bad)).toThrow("Invalid DEV_SLOT");
});
