import { describe, expect, it } from "vitest"

import { describeDevice } from "@/features/conversations/utils/describe-device"

describe("describeDevice", () => {
  it("names the kind and the browser, Edge before the Chrome it mimics", () => {
    expect(
      describeDevice("Mozilla/5.0 (Windows NT 10.0) Chrome/1 Safari/1 Edg/1")
    ).toBe("Desktop · Edge")
    expect(describeDevice("Mozilla/5.0 (iPhone) Mobile Safari/1")).toBe(
      "Mobile · Safari"
    )
    expect(describeDevice(null)).toBeNull()
  })
})
