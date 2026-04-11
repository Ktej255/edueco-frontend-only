import { validateBillingData, BillingInfo } from "./page";

describe("validateBillingData", () => {
  const validBillingInfo: BillingInfo = {
    name: "John Doe",
    email: "john@example.com",
    address: "123 Main St",
    city: "New York",
    state: "NY",
    zipCode: "10001",
    country: "USA",
  };

  it("should return an empty object when all required fields are valid", () => {
    const errors = validateBillingData(validBillingInfo);
    expect(errors).toEqual({});
  });

  it("should require a name", () => {
    const data = { ...validBillingInfo, name: "   " };
    const errors = validateBillingData(data);
    expect(errors.name).toBe("Name is required");
  });

  it("should require an email", () => {
    const data = { ...validBillingInfo, email: "   " };
    const errors = validateBillingData(data);
    expect(errors.email).toBe("Email is required");
  });

  it("should validate email format", () => {
    const invalidEmails = ["john", "john@", "john@example", "@example.com", "john.doe@.com"];

    invalidEmails.forEach(email => {
      const data = { ...validBillingInfo, email };
      const errors = validateBillingData(data);
      expect(errors.email).toBe("Invalid email format");
    });
  });

  it("should require an address", () => {
    const data = { ...validBillingInfo, address: "   " };
    const errors = validateBillingData(data);
    expect(errors.address).toBe("Address is required");
  });

  it("should require a city", () => {
    const data = { ...validBillingInfo, city: "   " };
    const errors = validateBillingData(data);
    expect(errors.city).toBe("City is required");
  });

  it("should require a zipCode", () => {
    const data = { ...validBillingInfo, zipCode: "   " };
    const errors = validateBillingData(data);
    expect(errors.zipCode).toBe("ZIP code is required");
  });

  it("should return multiple errors when multiple fields are missing/invalid", () => {
    const data: BillingInfo = {
      name: "",
      email: "invalid-email",
      address: "",
      city: "Chicago",
      state: "IL",
      zipCode: "",
      country: "USA",
    };

    const errors = validateBillingData(data);
    expect(errors).toEqual({
      name: "Name is required",
      email: "Invalid email format",
      address: "Address is required",
      zipCode: "ZIP code is required",
    });
  });
});
