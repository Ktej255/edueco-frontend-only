import { renderHook, act } from '@testing-library/react';
import { useSessionProgress } from '../useSessionProgress';
import * as progressStorage from '@/services/progressStorage';

jest.mock('@/services/progressStorage', () => ({
    savePrelimsSession: jest.fn(),
    getPrelimsSession: jest.fn(),
    markSegmentComplete: jest.fn(),
    isSegmentComplete: jest.fn(),
    saveAnalysisReport: jest.fn(),
    getAnalysisReport: jest.fn(),
}));

describe('useSessionProgress', () => {
    const defaultOptions = {
        cycleId: 1,
        dayId: 2,
        partId: 3,
        autoSaveInterval: 1000,
    };

    beforeEach(() => {
        jest.useFakeTimers();
        jest.clearAllMocks();
    });

    afterEach(() => {
        jest.runOnlyPendingTimers();
        jest.useRealTimers();
    });

    describe('initialization', () => {
        it('loads initial state when no saved progress exists', () => {
            (progressStorage.getPrelimsSession as jest.Mock).mockReturnValue(null);

            const { result } = renderHook(() => useSessionProgress(defaultOptions));

            expect(result.current.segmentIndex).toBe(0);
            expect(result.current.videoTimestamp).toBe(0);
            expect(result.current.phase).toBe('video');
            expect(result.current.isLoaded).toBe(true);
        });

        it('loads saved progress if it matches the current cycle, day, and part', () => {
            const savedSession = {
                cycleId: 1,
                dayId: 2,
                partId: 3,
                segmentIndex: 2,
                videoTimestamp: 120,
                phase: 'response' as const,
                lastUpdated: new Date().toISOString(),
            };
            (progressStorage.getPrelimsSession as jest.Mock).mockReturnValue(savedSession);

            const { result } = renderHook(() => useSessionProgress(defaultOptions));

            expect(result.current.segmentIndex).toBe(2);
            expect(result.current.videoTimestamp).toBe(120);
            expect(result.current.phase).toBe('response');
            expect(result.current.isLoaded).toBe(true);
        });

        it('ignores saved progress if cycle, day, or part do not match', () => {
            const savedSession = {
                cycleId: 1,
                dayId: 2,
                partId: 4, // different part
                segmentIndex: 2,
                videoTimestamp: 120,
                phase: 'response' as const,
                lastUpdated: new Date().toISOString(),
            };
            (progressStorage.getPrelimsSession as jest.Mock).mockReturnValue(savedSession);

            const { result } = renderHook(() => useSessionProgress(defaultOptions));

            expect(result.current.segmentIndex).toBe(0);
            expect(result.current.videoTimestamp).toBe(0);
            expect(result.current.phase).toBe('video');
            expect(result.current.isLoaded).toBe(true);
        });
    });

    describe('state updates and saving', () => {
        it('updates phase and saves progress', () => {
            const { result } = renderHook(() => useSessionProgress(defaultOptions));

            act(() => {
                result.current.setPhase('response');
            });

            expect(result.current.phase).toBe('response');
            expect(progressStorage.savePrelimsSession).toHaveBeenCalledWith(
                expect.objectContaining({
                    cycleId: 1,
                    dayId: 2,
                    partId: 3,
                    segmentIndex: 0,
                    videoTimestamp: 0,
                    phase: 'response',
                })
            );
        });

        it('updates segment and saves progress', () => {
            const { result } = renderHook(() => useSessionProgress(defaultOptions));

            act(() => {
                result.current.setSegment(1);
            });

            expect(result.current.segmentIndex).toBe(1);
            expect(result.current.videoTimestamp).toBe(0);
            expect(result.current.phase).toBe('video');
            expect(progressStorage.savePrelimsSession).toHaveBeenCalledWith(
                expect.objectContaining({
                    segmentIndex: 1,
                    videoTimestamp: 0,
                    phase: 'video',
                })
            );
        });
    });

    describe('video timestamp debouncing', () => {
        it('debounces video timestamp saves', () => {
            const { result } = renderHook(() => useSessionProgress(defaultOptions));

            act(() => {
                result.current.setPhase('video');
            });
            (progressStorage.savePrelimsSession as jest.Mock).mockClear();

            act(() => {
                result.current.updateVideoTimestamp(10);
                result.current.updateVideoTimestamp(20);
                result.current.updateVideoTimestamp(30);
            });

            expect(result.current.videoTimestamp).toBe(30);

            expect(progressStorage.savePrelimsSession).not.toHaveBeenCalled();

            act(() => {
                jest.runAllTimers();
            });

            expect(progressStorage.savePrelimsSession).toHaveBeenCalledTimes(1);
            expect(progressStorage.savePrelimsSession).toHaveBeenCalledWith(
                expect.objectContaining({
                    videoTimestamp: 30,
                })
            );
        });

        it('saves immediately if enough time has passed since last save', () => {
            const { result } = renderHook(() => useSessionProgress(defaultOptions));

            // Force a save to set lastSavedRef
            act(() => {
                result.current.setPhase('video'); // Immediate save
            });

            expect(progressStorage.savePrelimsSession).toHaveBeenCalledTimes(1);

            // Advance time past the autoSaveInterval
            act(() => {
                jest.advanceTimersByTime(1500);
            });

            // Update timestamp, should save immediately since interval passed
            act(() => {
                result.current.updateVideoTimestamp(50);
            });

            expect(progressStorage.savePrelimsSession).toHaveBeenCalledTimes(2);
            expect(progressStorage.savePrelimsSession).toHaveBeenLastCalledWith(
                expect.objectContaining({
                    videoTimestamp: 50,
                })
            );
        });
    });

    describe('segment completion and reports', () => {
        it('marks segment complete', () => {
            const { result } = renderHook(() => useSessionProgress(defaultOptions));

            act(() => {
                result.current.completeSegment(0);
            });

            expect(progressStorage.markSegmentComplete).toHaveBeenCalledWith(1, 2, 3, 0);
        });

        it('checks segment complete', () => {
            (progressStorage.isSegmentComplete as jest.Mock).mockReturnValue(true);

            const { result } = renderHook(() => useSessionProgress(defaultOptions));
            const isComplete = result.current.checkSegmentComplete(0);

            expect(progressStorage.isSegmentComplete).toHaveBeenCalledWith(1, 2, 3, 0);
            expect(isComplete).toBe(true);
        });

        it('saves report', () => {
            const { result } = renderHook(() => useSessionProgress(defaultOptions));
            const mockReport = {
                recallScore: 80,
                notes: 'test notes'
            } as any;

            act(() => {
                result.current.saveReport(0, mockReport);
            });

            expect(progressStorage.saveAnalysisReport).toHaveBeenCalledWith(
                expect.objectContaining({
                    ...mockReport,
                    segmentKey: '1-2-3-1',
                })
            );
        });

        it('gets report', () => {
            const mockReport = { recallScore: 80, segmentKey: '1-2-3-1' } as any;
            (progressStorage.getAnalysisReport as jest.Mock).mockReturnValue(mockReport);

            const { result } = renderHook(() => useSessionProgress(defaultOptions));
            const report = result.current.getReport(0);

            expect(progressStorage.getAnalysisReport).toHaveBeenCalledWith('1-2-3-1');
            expect(report).toEqual(mockReport);
        });
    });

    describe('event listeners', () => {
        let addEventListenerSpy: jest.SpyInstance;
        let removeEventListenerSpy: jest.SpyInstance;

        beforeEach(() => {
            addEventListenerSpy = jest.spyOn(window, 'addEventListener');
            removeEventListenerSpy = jest.spyOn(window, 'removeEventListener');
            jest.spyOn(document, 'addEventListener');
            jest.spyOn(document, 'removeEventListener');
        });

        afterEach(() => {
            jest.restoreAllMocks();
        });

        it('adds and removes event listeners', () => {
            const { unmount } = renderHook(() => useSessionProgress(defaultOptions));

            expect(window.addEventListener).toHaveBeenCalledWith('beforeunload', expect.any(Function));
            expect(document.addEventListener).toHaveBeenCalledWith('visibilitychange', expect.any(Function));

            unmount();

            expect(window.removeEventListener).toHaveBeenCalledWith('beforeunload', expect.any(Function));
            expect(document.removeEventListener).toHaveBeenCalledWith('visibilitychange', expect.any(Function));
        });

        it('saves progress on beforeunload if not complete', () => {
            const { result } = renderHook(() => useSessionProgress(defaultOptions));

            // Advance state
            act(() => {
                result.current.updateVideoTimestamp(100);
            });

            // Clear mock calls from initialization and timestamp update
            (progressStorage.savePrelimsSession as jest.Mock).mockClear();

            // Trigger beforeunload
            const beforeUnloadEvent = new Event('beforeunload');
            act(() => {
                window.dispatchEvent(beforeUnloadEvent);
            });

            expect(progressStorage.savePrelimsSession).toHaveBeenCalledTimes(1);
            expect(progressStorage.savePrelimsSession).toHaveBeenCalledWith(
                expect.objectContaining({
                    videoTimestamp: 100,
                    phase: 'video',
                })
            );
        });

        it('does not save progress on beforeunload if complete', () => {
            const { result } = renderHook(() => useSessionProgress(defaultOptions));

            // Complete phase
            act(() => {
                result.current.setPhase('complete');
            });

            (progressStorage.savePrelimsSession as jest.Mock).mockClear();

            // Trigger beforeunload
            const beforeUnloadEvent = new Event('beforeunload');
            act(() => {
                window.dispatchEvent(beforeUnloadEvent);
            });

            expect(progressStorage.savePrelimsSession).not.toHaveBeenCalled();
        });

        it('saves progress on visibilitychange when hidden and not complete', () => {
            const { result } = renderHook(() => useSessionProgress(defaultOptions));

            // Advance state
            act(() => {
                result.current.updateVideoTimestamp(100);
            });

            (progressStorage.savePrelimsSession as jest.Mock).mockClear();

            // Mock document visibility state to hidden
            Object.defineProperty(document, 'visibilityState', {
                configurable: true,
                get: () => 'hidden',
            });

            // Trigger visibilitychange
            const visibilityEvent = new Event('visibilitychange');
            act(() => {
                document.dispatchEvent(visibilityEvent);
            });

            expect(progressStorage.savePrelimsSession).toHaveBeenCalledTimes(1);
        });

        it('does not save progress on visibilitychange when visible', () => {
            renderHook(() => useSessionProgress(defaultOptions));

            (progressStorage.savePrelimsSession as jest.Mock).mockClear();

            // Mock document visibility state to visible
            Object.defineProperty(document, 'visibilityState', {
                configurable: true,
                get: () => 'visible',
            });

            // Trigger visibilitychange
            const visibilityEvent = new Event('visibilitychange');
            act(() => {
                document.dispatchEvent(visibilityEvent);
            });

            expect(progressStorage.savePrelimsSession).not.toHaveBeenCalled();
        });
    });
});
