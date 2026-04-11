const { isValidRedirectUrl } = require("../utils");

describe("isValidRedirectUrl", () => {
  const originalWindow = global.window;

  beforeEach(() => {
    // Mock window.location.origin
    delete global.window;
    global.window = {
      location: {
        origin: "https://example.com",
      },
    };
  });

  afterAll(() => {
    global.window = originalWindow;
  });

  it("should return true for relative URLs", () => {
    expect(isValidRedirectUrl("/dashboard")).toBe(true);
    expect(isValidRedirectUrl("/settings/profile")).toBe(true);
    expect(isValidRedirectUrl("/")).toBe(true);
  });

  it("should return false for protocol-relative URLs", () => {
    expect(isValidRedirectUrl("//malicious.com")).toBe(false);
  });

  it("should return true for same-origin URLs", () => {
    expect(isValidRedirectUrl("https://example.com/dashboard")).toBe(true);
  });

  it("should return true for trusted payment domains", () => {
    expect(isValidRedirectUrl("https://razorpay.com/pay")).toBe(true);
    expect(isValidRedirectUrl("https://api.razorpay.com/v1/checkout")).toBe(true);
    expect(isValidRedirectUrl("https://checkout.stripe.com/pay")).toBe(true);
    expect(isValidRedirectUrl("https://instamojo.com/@user")).toBe(true);
  });

  it("should return true for trusted SSO domains", () => {
    expect(isValidRedirectUrl("https://accounts.google.com/o/oauth2/auth")).toBe(true);
    expect(isValidRedirectUrl("https://login.microsoftonline.com/common/oauth2")).toBe(true);
  });

  it("should return true for communication protocols", () => {
    expect(isValidRedirectUrl("tel:+1234567890")).toBe(true);
    expect(isValidRedirectUrl("mailto:test@example.com")).toBe(true);
    expect(isValidRedirectUrl("sms:+1234567890?body=hello")).toBe(true);
  });

  it("should return false for untrusted external domains", () => {
    expect(isValidRedirectUrl("https://malicious.com")).toBe(false);
    expect(isValidRedirectUrl("http://attacker.org/steal")).toBe(false);
  });

  it("should return false for non-http/https protocols (except allowed ones)", () => {
    expect(isValidRedirectUrl("javascript:alert(1)")).toBe(false);
    expect(isValidRedirectUrl("data:text/html,<script>alert(1)</script>")).toBe(false);
    expect(isValidRedirectUrl("file:///etc/passwd")).toBe(false);
  });

  it("should return false for empty or null URLs", () => {
    expect(isValidRedirectUrl("")).toBe(false);
    expect(isValidRedirectUrl(null)).toBe(false);
    expect(isValidRedirectUrl(undefined)).toBe(false);
  });

  it("should return true for localhost in development", () => {
    const originalEnv = process.env.NODE_ENV;
    process.env.NODE_ENV = "development";
    expect(isValidRedirectUrl("http://localhost:3000/callback")).toBe(true);
    process.env.NODE_ENV = originalEnv;
  });
});
