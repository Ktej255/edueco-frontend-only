import { renderHook, waitFor } from "@testing-library/react";
import { useMyCourses } from "@/hooks/use-api";
import api from "@/lib/api";

// Mock the API module
jest.mock("@/lib/api", () => ({
  get: jest.fn(),
  post: jest.fn(),
  put: jest.fn(),
  delete: jest.fn(),
  patch: jest.fn(),
}));

describe("useMyCourses", () => {
  let consoleErrorSpy: jest.SpyInstance;

  beforeEach(() => {
    jest.clearAllMocks();
    consoleErrorSpy = jest.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    consoleErrorSpy.mockRestore();
  });

  it("should fetch courses successfully", async () => {
    const mockCourses = [
      { id: 1, title: "Course 1" },
      { id: 2, title: "Course 2" },
    ];
    (api.get as jest.Mock).mockResolvedValueOnce({ data: mockCourses });

    const { result } = renderHook(() => useMyCourses());

    // Initial state
    expect(result.current.loading).toBe(true);
    expect(result.current.courses).toEqual([]);

    // Wait for the effect to complete
    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(api.get).toHaveBeenCalledWith("/courses/my-courses");
    expect(result.current.courses).toEqual(mockCourses);
  });

  it("should handle error when fetching courses fails", async () => {
    const error = new Error("Network Error");
    (api.get as jest.Mock).mockRejectedValueOnce(error);

    const { result } = renderHook(() => useMyCourses());

    // Initial state
    expect(result.current.loading).toBe(true);
    expect(result.current.courses).toEqual([]);

    // Wait for the effect to complete
    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(api.get).toHaveBeenCalledWith("/courses/my-courses");
    expect(result.current.courses).toEqual([]); // Courses should remain empty
    expect(console.error).toHaveBeenCalledWith("Failed to fetch my courses:", error);
  });
});
