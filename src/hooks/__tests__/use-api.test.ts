import { renderHook, waitFor } from "@testing-library/react";
import { useTasks } from "../use-api";
import api from "@/lib/api";

jest.mock("@/lib/api", () => ({
  get: jest.fn(),
  post: jest.fn(),
}));

describe("useTasks", () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  it("should fetch tasks successfully", async () => {
    const mockTasks = [{ id: 1, title: "Task 1" }, { id: 2, title: "Task 2" }];
    (api.get as jest.Mock).mockResolvedValue({ data: mockTasks });

    const { result } = renderHook(() => useTasks());

    expect(result.current.loading).toBe(true);
    expect(result.current.tasks).toEqual([]);

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(result.current.tasks).toEqual(mockTasks);
    expect(api.get).toHaveBeenCalledWith("/tasks/");
  });

  it("should handle error when fetching tasks", async () => {
    const mockError = new Error("Failed to fetch");
    (api.get as jest.Mock).mockRejectedValue(mockError);

    // Spy on console.error to prevent it from cluttering the test output
    const consoleSpy = jest.spyOn(console, "error").mockImplementation(() => {});

    const { result } = renderHook(() => useTasks());

    expect(result.current.loading).toBe(true);
    expect(result.current.tasks).toEqual([]);

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(result.current.tasks).toEqual([]);
    expect(api.get).toHaveBeenCalledWith("/tasks/");
    expect(consoleSpy).toHaveBeenCalledWith("Failed to fetch tasks:", mockError);

    consoleSpy.mockRestore();
  });
});
