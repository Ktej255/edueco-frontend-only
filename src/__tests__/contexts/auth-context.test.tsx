import React from "react";
import { render, screen, waitFor } from "@testing-library/react";
import { AuthProvider, useAuth } from "@/contexts/auth-context";
import api from "@/lib/api";

// Mock the API client
jest.mock("@/lib/api", () => ({
  get: jest.fn(),
  post: jest.fn(),
}));

// Mock next/navigation
jest.mock("next/navigation", () => ({
  useRouter: () => ({
    push: jest.fn(),
  }),
}));

// Mock localStorage
const localStorageMock = (() => {
  let store: Record<string, string> = {};
  return {
    getItem: jest.fn((key: string) => store[key] || null),
    setItem: jest.fn((key: string, value: string) => {
      store[key] = value.toString();
    }),
    removeItem: jest.fn((key: string) => {
      delete store[key];
    }),
    clear: jest.fn(() => {
      store = {};
    }),
  };
})();

Object.defineProperty(window, "localStorage", {
  value: localStorageMock,
});

const TestComponent = () => {
  const { user, loading, token } = useAuth();

  return (
    <div>
      <div data-testid="loading">{loading ? "true" : "false"}</div>
      <div data-testid="user">{user ? user.email : "no user"}</div>
      <div data-testid="token">{token || "no token"}</div>
    </div>
  );
};

describe("AuthContext", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    localStorageMock.clear();
    // Suppress console.error for expected errors in tests
    jest.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    (console.error as jest.Mock).mockRestore();
  });

  it("handles fetchCurrentUser error path correctly", async () => {
    // 1. Arrange: setup token in localStorage and make api.get reject
    localStorageMock.setItem("token", "invalid-or-expired-token");
    const mockError = new Error("Unauthorized");
    (api.get as jest.Mock).mockRejectedValueOnce(mockError);

    // 2. Act: render the provider
    render(
      <AuthProvider>
        <TestComponent />
      </AuthProvider>
    );

    // Initial state (before useEffect finishes, loading might be true)
    // Then it fetches user

    // 3. Assert: wait for the loading to finish
    await waitFor(() => {
      expect(screen.getByTestId("loading").textContent).toBe("false");
    });

    // Check that api.get was called
    expect(api.get).toHaveBeenCalledWith("/users/me");

    // Check that token was removed from localStorage
    expect(localStorageMock.removeItem).toHaveBeenCalledWith("token");

    // Check that the state was updated properly (user is null, token is null)
    expect(screen.getByTestId("user").textContent).toBe("no user");
    expect(screen.getByTestId("token").textContent).toBe("no token");

    // Check that console.error was called
    expect(console.error).toHaveBeenCalledWith("Failed to fetch user:", mockError);
  });

  it("handles fetchCurrentUser happy path correctly", async () => {
    // Arrange: setup token and make api.get resolve with user data
    localStorageMock.setItem("token", "valid-token");
    const mockUser = {
      id: 1,
      email: "test@example.com",
      full_name: "Test User",
      coins: 100,
      streak_days: 5,
      role: "student",
    };
    (api.get as jest.Mock).mockResolvedValueOnce({ data: mockUser });

    // Act
    render(
      <AuthProvider>
        <TestComponent />
      </AuthProvider>
    );

    // Assert
    await waitFor(() => {
      expect(screen.getByTestId("loading").textContent).toBe("false");
    });

    expect(api.get).toHaveBeenCalledWith("/users/me");
    expect(screen.getByTestId("user").textContent).toBe("test@example.com");
    expect(screen.getByTestId("token").textContent).toBe("valid-token");
  });
});
