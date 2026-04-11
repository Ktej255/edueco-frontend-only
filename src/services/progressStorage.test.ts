import { getLearningProgress, saveLearningProgress } from './progressStorage';

describe('progressStorage', () => {
    let originalLocalStorage: Storage;

    beforeEach(() => {
        // Clear all mock instances and calls to constructor and all methods
        jest.clearAllMocks();

        // Save the original localStorage
        originalLocalStorage = window.localStorage;
    });

    afterEach(() => {
        // Restore the original localStorage
        Object.defineProperty(window, 'localStorage', {
            value: originalLocalStorage,
            writable: true,
        });
    });

    describe('safeStorage error paths', () => {
        it('should handle localStorage.getItem throwing an error', () => {
            // Mock localStorage.getItem to throw an error
            const mockGetItem = jest.fn().mockImplementation(() => {
                throw new Error('QuotaExceededError');
            });

            Object.defineProperty(window, 'localStorage', {
                value: {
                    ...originalLocalStorage,
                    getItem: mockGetItem,
                },
                writable: true,
            });

            // Call getLearningProgress, which internally calls safeStorage.getItem
            const result = getLearningProgress();

            // It should return the DEFAULT_PROGRESS when safeStorage.getItem returns null (because it caught the error)
            expect(result).toBeDefined();
            expect(result.prelims).toBeNull();
            expect(result.completedSegments).toEqual([]);
            expect(mockGetItem).toHaveBeenCalledWith('edueco_learning_progress');
        });

        it('should handle localStorage.setItem throwing an error', () => {
            // Mock localStorage.setItem to throw an error
            const mockSetItem = jest.fn().mockImplementation(() => {
                throw new Error('QuotaExceededError');
            });

            // Mock console.error to avoid littering the test output
            const consoleSpy = jest.spyOn(console, 'error').mockImplementation(() => {});

            Object.defineProperty(window, 'localStorage', {
                value: {
                    ...originalLocalStorage,
                    setItem: mockSetItem,
                    getItem: jest.fn().mockReturnValue(null), // To avoid parse error in getLearningProgress
                },
                writable: true,
            });

            // Call saveLearningProgress, which internally calls safeStorage.setItem
            // It shouldn't throw
            expect(() => saveLearningProgress({ completedSegments: ['1-1-1-1'] })).not.toThrow();

            expect(mockSetItem).toHaveBeenCalled();
            expect(consoleSpy).toHaveBeenCalledWith('Failed to save to localStorage:', expect.any(Error));

            consoleSpy.mockRestore();
        });

        it('should handle window being undefined for getItem', () => {
            const originalWindow = global.window;

            // Temporary remove window
            // @ts-ignore
            delete global.window;

            try {
                const result = getLearningProgress();
                expect(result).toBeDefined();
                expect(result.prelims).toBeNull();
            } finally {
                // Restore window
                global.window = originalWindow;
            }
        });

        it('should handle window being undefined for setItem', () => {
            const originalWindow = global.window;

            // Temporary remove window
            // @ts-ignore
            delete global.window;

            try {
                expect(() => saveLearningProgress({ completedSegments: ['1-1-1-1'] })).not.toThrow();
            } finally {
                // Restore window
                global.window = originalWindow;
            }
        });
    });
});
