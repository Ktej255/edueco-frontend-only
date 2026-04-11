import { validateBillingInfoData, BillingInfo } from "../../../src/app/(dashboard)/student/checkout/page";

describe("validateBillingInfoData", () => {
  const validBillingInfo: BillingInfo = {
    name: "John Doe",
    email: "john@example.com",
    address: "123 Main St",
    city: "New York",
    state: "NY",
    zipCode: "10001",
    country: "USA",
  };

  it("should return an empty object for valid data", () => {
    const errors = validateBillingInfoData(validBillingInfo);
    expect(errors).toEqual({});
  });

  it("should return errors for missing required fields", () => {
    const invalidInfo: BillingInfo = {
      ...validBillingInfo,
      name: "",
      email: "",
      address: "",
      city: "",
      zipCode: "",
    };
    const errors = validateBillingInfoData(invalidInfo);
    expect(errors).toEqual({
      name: "Name is required",
      email: "Email is required",
      address: "Address is required",
      city: "City is required",
      zipCode: "ZIP code is required",
    });
  });

  it("should return errors for whitespace-only required fields", () => {
    const invalidInfo: BillingInfo = {
      ...validBillingInfo,
      name: "   ",
      email: "   ",
      address: "   ",
      city: "   ",
      zipCode: "   ",
    };
    const errors = validateBillingInfoData(invalidInfo);
    expect(errors).toEqual({
      name: "Name is required",
      email: "Email is required",
      address: "Address is required",
      city: "City is required",
      zipCode: "ZIP code is required",
    });
  });

  it("should return an error for invalid email format", () => {
    const invalidEmails = [
      "plainaddress",
      "@no-local-part.com",
      "no-at-sign.com",
      "spaces in@email.com",
    ];

    invalidEmails.forEach((email) => {
      const invalidInfo: BillingInfo = { ...validBillingInfo, email };
      const errors = validateBillingInfoData(invalidInfo);
      expect(errors).toEqual({ email: "Invalid email format" });
    });
  });
});
