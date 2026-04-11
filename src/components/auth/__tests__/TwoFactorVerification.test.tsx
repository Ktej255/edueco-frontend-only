import React from "react";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { TwoFactorVerification } from "../TwoFactorVerification";
import "@testing-library/jest-dom";

describe("TwoFactorVerification", () => {
  const mockOnVerify = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("should render successfully", () => {
    render(<TwoFactorVerification onVerify={mockOnVerify} />);
    expect(screen.getByText("Two-Factor Authentication")).toBeInTheDocument();
    expect(
      screen.getByText("Enter the 6-digit code from your authenticator app")
    ).toBeInTheDocument();
  });

  it("should display error when submitting an empty code", () => {
    render(<TwoFactorVerification onVerify={mockOnVerify} />);
    const verifyButton = screen.getByRole("button", { name: "Verify" });
    expect(verifyButton).toBeDisabled();
  });

  it("should display error if code is less than 6 digits for TOTP", async () => {
    render(<TwoFactorVerification onVerify={mockOnVerify} />);
    const input = screen.getByLabelText("Verification Code");

    await userEvent.type(input, "123");

    const verifyButton = screen.getByRole("button", { name: "Verify" });
    fireEvent.click(verifyButton);

    expect(await screen.findByText("Code must be 6 digits")).toBeInTheDocument();
    expect(mockOnVerify).not.toHaveBeenCalled();
  });

  it("should call onVerify successfully with 6-digit code", async () => {
    mockOnVerify.mockResolvedValueOnce(undefined);
    render(<TwoFactorVerification onVerify={mockOnVerify} />);
    const input = screen.getByLabelText("Verification Code");

    await userEvent.type(input, "123456");

    const verifyButton = screen.getByRole("button", { name: "Verify" });
    fireEvent.click(verifyButton);

    await waitFor(() => {
      expect(mockOnVerify).toHaveBeenCalledWith("123456");
    });
  });

  it("should display error message from API response on verification failure", async () => {
    // This tests the missing error path
    const apiError = {
      response: {
        data: {
          detail: "Specific API error message.",
        },
      },
    };
    mockOnVerify.mockRejectedValueOnce(apiError);

    render(<TwoFactorVerification onVerify={mockOnVerify} />);
    const input = screen.getByLabelText("Verification Code");

    await userEvent.type(input, "123456");

    const verifyButton = screen.getByRole("button", { name: "Verify" });
    fireEvent.click(verifyButton);

    // Verify the specific error message is displayed
    expect(await screen.findByText("Specific API error message.")).toBeInTheDocument();
  });

  it("should display fallback error message on verification failure without detail", async () => {
    // This tests the fallback for the missing error path
    const genericError = new Error("Something went wrong");
    mockOnVerify.mockRejectedValueOnce(genericError);

    render(<TwoFactorVerification onVerify={mockOnVerify} />);
    const input = screen.getByLabelText("Verification Code");

    await userEvent.type(input, "123456");

    const verifyButton = screen.getByRole("button", { name: "Verify" });
    fireEvent.click(verifyButton);

    // Verify the fallback error message is displayed
    expect(await screen.findByText("Invalid code. Please try again.")).toBeInTheDocument();
  });
});
