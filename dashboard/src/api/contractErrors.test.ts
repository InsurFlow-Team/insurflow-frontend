import { describe, it, expect } from "vitest";
import { parseContractError } from "./contractErrors";
import { AxiosError, AxiosHeaders } from "axios";

describe("parseContractError", () => {
  it("maps POLICY_EXPIRED code to Arabic message and legal reason", () => {
    const error = new AxiosError(
      "Request failed with status code 400",
      "ERR_BAD_REQUEST",
      undefined,
      {},
      {
        status: 400,
        statusText: "Bad Request",
        headers: {},
        config: { headers: new AxiosHeaders() },
        data: {
          success: false,
          message: "Policy has expired",
          errors: [{ code: "POLICY_EXPIRED" }],
        },
      },
    );

    const parsed = parseContractError(error);
    expect(parsed.code).toBe("POLICY_EXPIRED");
    expect(parsed.category).toBe("policy_eligibility");
    expect(parsed.titleAr).toBe("وثيقة التأمين منتهية الصلاحية");
    expect(parsed.canQuickReject).toBe(true);
    expect(parsed.canRequestOverride).toBe(true);
    expect(parsed.legalReasonAr).toContain("انتهاء سريان وثيقة التأمين");
  });

  it("maps 404 status without specific code to ENDPOINT_NOT_FOUND gracefully", () => {
    const error = new AxiosError(
      "Request failed with status code 404",
      "ERR_BAD_REQUEST",
      undefined,
      {},
      {
        status: 404,
        statusText: "Not Found",
        headers: {},
        config: { headers: new AxiosHeaders() },
        data: {},
      },
    );

    const parsed = parseContractError(error);
    expect(parsed.code).toBe("ENDPOINT_NOT_FOUND");
    expect(parsed.category).toBe("technical");
    expect(parsed.titleAr).toBe("خدمة الربط غير متاحة مؤقتاً");
    expect(parsed.canRetry).toBe(true);
  });

  it("maps network connectivity errors to NETWORK_ERROR", () => {
    const error = new AxiosError(
      "Network Error",
      "ERR_NETWORK",
      undefined,
      {},
      undefined,
    );

    const parsed = parseContractError(error);
    expect(parsed.code).toBe("NETWORK_ERROR");
    expect(parsed.category).toBe("technical");
    expect(parsed.titleAr).toBe("تعذر الاتصال بالخادم");
  });
});
