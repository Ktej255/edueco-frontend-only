import { logActivity } from "../activity-tracker";
import api from "../api";

jest.mock("../api", () => ({
  __esModule: true,
  default: {
    post: jest.fn(),
  },
}));

describe("logActivity", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("should call api.post with correct arguments when details are provided", async () => {
    (api.post as jest.Mock).mockResolvedValueOnce({});

    await logActivity("test-action", "test-details");

    expect(api.post).toHaveBeenCalledWith("/analytics/events", {
      event_type: "test-action",
      event_data: { details: "test-details" },
    });
  });

  it("should call api.post with correct arguments when details are not provided", async () => {
    (api.post as jest.Mock).mockResolvedValueOnce({});

    await logActivity("test-action");

    expect(api.post).toHaveBeenCalledWith("/analytics/events", {
      event_type: "test-action",
      event_data: {},
    });
  });

  it("should log error to console when api call fails", async () => {
    const error = new Error("API failure");
    (api.post as jest.Mock).mockRejectedValueOnce(error);
    const consoleSpy = jest.spyOn(console, "error").mockImplementation(() => {});

    await logActivity("test-action");

    expect(consoleSpy).toHaveBeenCalledWith("Failed to log activity", error);

    consoleSpy.mockRestore();
  });
});
