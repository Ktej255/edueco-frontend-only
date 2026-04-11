import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import "@testing-library/jest-dom";
import MeditationPage from "./page";
import api from "@/lib/api";

jest.mock("@/lib/api", () => ({
  __esModule: true,
  default: {
    post: jest.fn(),
  },
}));

describe("MeditationPage", () => {
  beforeEach(() => {
    jest.useFakeTimers();
    // Set time to 19:00 (7 PM) so it's unlocked
    jest.setSystemTime(new Date("2024-01-01T19:00:00"));

    // Mock alert and console.error
    jest.spyOn(window, "alert").mockImplementation(() => {});
    jest.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  it("should handle audio ended and log session successfully", async () => {
    (api.post as jest.Mock).mockResolvedValueOnce({ data: {} });

    const { container } = render(<MeditationPage />);

    // Check if it's unlocked
    expect(screen.getByText("Ready to Meditate?")).toBeInTheDocument();

    const audioElement = container.querySelector("audio");
    expect(audioElement).toBeInTheDocument();

    // Trigger onEnded
    fireEvent.ended(audioElement!);

    // Verify api call and alert
    await waitFor(() => {
      expect(api.post).toHaveBeenCalledWith("/meditation/log", { minutes_listened: 15 });
    });

    expect(window.alert).toHaveBeenCalledWith("Session Complete! 15 minutes logged.");
  });

  it("should handle audio ended and log error if api fails", async () => {
    const error = new Error("API Error");
    (api.post as jest.Mock).mockRejectedValueOnce(error);

    const { container } = render(<MeditationPage />);

    const audioElement = container.querySelector("audio");
    expect(audioElement).toBeInTheDocument();

    // Trigger onEnded
    fireEvent.ended(audioElement!);

    // Verify api call and console.error
    await waitFor(() => {
      expect(api.post).toHaveBeenCalledWith("/meditation/log", { minutes_listened: 15 });
    });

    expect(console.error).toHaveBeenCalledWith("Failed to log session", error);
  });
});
