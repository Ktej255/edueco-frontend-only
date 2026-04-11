import { renderHook, act } from "@testing-library/react";
import { useDebounce } from "@/hooks/use-debounce";

describe("useDebounce", () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it("should return the initial value immediately", () => {
    const { result } = renderHook(() => useDebounce("initial", 500));
    expect(result.current).toBe("initial");
  });

  it("should update the value after the default delay", () => {
    const { result, rerender } = renderHook(
      ({ value, delay }) => useDebounce(value, delay),
      {
        initialProps: { value: "initial", delay: 500 },
      }
    );

    expect(result.current).toBe("initial");

    // Rerender with a new value
    rerender({ value: "updated", delay: 500 });

    // Value should not update immediately
    expect(result.current).toBe("initial");

    // Fast-forward time by 499ms
    act(() => {
      jest.advanceTimersByTime(499);
    });
    expect(result.current).toBe("initial");

    // Fast-forward time by 1ms (total 500ms)
    act(() => {
      jest.advanceTimersByTime(1);
    });
    expect(result.current).toBe("updated");
  });

  it("should update the value after a custom delay", () => {
    const { result, rerender } = renderHook(
      ({ value, delay }) => useDebounce(value, delay),
      {
        initialProps: { value: "initial", delay: 1000 },
      }
    );

    expect(result.current).toBe("initial");

    // Rerender with a new value
    rerender({ value: "updated", delay: 1000 });

    // Value should not update immediately
    expect(result.current).toBe("initial");

    // Fast-forward time by 999ms
    act(() => {
      jest.advanceTimersByTime(999);
    });
    expect(result.current).toBe("initial");

    // Fast-forward time by 1ms (total 1000ms)
    act(() => {
      jest.advanceTimersByTime(1);
    });
    expect(result.current).toBe("updated");
  });

  it("should cancel the previous timeout if value changes before the delay finishes", () => {
    const { result, rerender } = renderHook(
      ({ value, delay }) => useDebounce(value, delay),
      {
        initialProps: { value: "initial", delay: 500 },
      }
    );

    expect(result.current).toBe("initial");

    // Rerender with first updated value
    rerender({ value: "updated1", delay: 500 });
    expect(result.current).toBe("initial");

    // Fast-forward time by 250ms
    act(() => {
      jest.advanceTimersByTime(250);
    });
    expect(result.current).toBe("initial");

    // Rerender with second updated value before the 500ms delay finishes
    rerender({ value: "updated2", delay: 500 });
    expect(result.current).toBe("initial");

    // Fast-forward time by another 250ms (total 500ms since first update)
    act(() => {
      jest.advanceTimersByTime(250);
    });
    // The value should still be initial because the first timeout was cancelled
    expect(result.current).toBe("initial");

    // Fast-forward time by another 250ms (total 500ms since second update)
    act(() => {
      jest.advanceTimersByTime(250);
    });
    expect(result.current).toBe("updated2");
  });
});
