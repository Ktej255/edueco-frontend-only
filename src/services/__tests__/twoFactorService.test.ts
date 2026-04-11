import axios from "axios";
import { twoFactorService } from "../twoFactorService";

jest.mock("axios");
const mockedAxios = axios as jest.Mocked<typeof axios>;

describe("TwoFactorService", () => {
  beforeEach(() => {
    // Clear all mocks before each test
    jest.clearAllMocks();

    // Mock localStorage
    const localStorageMock = (() => {
      let store: Record<string, string> = {};
      return {
        getItem: jest.fn((key: string) => store[key] || null),
        setItem: jest.fn((key: string, value: string) => {
          store[key] = value.toString();
        }),
        clear: jest.fn(() => {
          store = {};
        }),
        removeItem: jest.fn((key: string) => {
          delete store[key];
        }),
      };
    })();
    Object.defineProperty(window, "localStorage", {
      value: localStorageMock,
      writable: true,
    });
  });

  describe("verifySetup", () => {
    const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

    it("should call API with correct payload and token in headers", async () => {
      const mockToken = "mock-jwt-token";
      window.localStorage.setItem("token", mockToken);

      const mockResponse = {
        data: {
          success: true,
          backup_codes: ["code1", "code2"],
          message: "Setup verified",
        },
      };

      mockedAxios.post.mockResolvedValueOnce(mockResponse);

      const secret = "test-secret";
      const code = "123456";

      const result = await twoFactorService.verifySetup(secret, code);

      expect(mockedAxios.post).toHaveBeenCalledTimes(1);
      expect(mockedAxios.post).toHaveBeenCalledWith(
        `${API_URL}/api/v1/2fa/verify-setup`,
        { secret, code },
        {
          headers: {
            Authorization: `Bearer ${mockToken}`,
          },
        }
      );
      expect(result).toEqual(mockResponse.data);
    });

    it("should call API with an empty string if token is missing in localStorage", async () => {
      // Don't set token in localStorage

      const mockResponse = {
        data: {
          success: true,
          backup_codes: ["code1", "code2"],
          message: "Setup verified",
        },
      };

      mockedAxios.post.mockResolvedValueOnce(mockResponse);

      const secret = "test-secret";
      const code = "123456";

      await twoFactorService.verifySetup(secret, code);

      expect(mockedAxios.post).toHaveBeenCalledTimes(1);
      expect(mockedAxios.post).toHaveBeenCalledWith(
        `${API_URL}/api/v1/2fa/verify-setup`,
        { secret, code },
        {
          headers: {
            Authorization: `Bearer `, // Empty token string expected
          },
        }
      );
    });

    it("should correctly handle API errors", async () => {
      const mockToken = "mock-jwt-token";
      window.localStorage.setItem("token", mockToken);

      const mockError = new Error("API Request Failed");
      mockedAxios.post.mockRejectedValueOnce(mockError);

      const secret = "test-secret";
      const code = "123456";

      await expect(twoFactorService.verifySetup(secret, code)).rejects.toThrow(
        "API Request Failed"
      );
    });
  });
});
