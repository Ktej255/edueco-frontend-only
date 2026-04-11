import { getLearningProgress } from '../progressStorage';

describe('progressStorage', () => {
    beforeEach(() => {
        // Clear localStorage before each test
        localStorage.clear();
        jest.clearAllMocks();
    });

    describe('getLearningProgress', () => {
        const STORAGE_KEY = 'edueco_learning_progress';

        it('returns default progress when localStorage is empty', () => {
            const progress = getLearningProgress();
            expect(progress).toBeDefined();
            expect(progress.prelims).toBeNull();
            expect(progress.completedSegments).toEqual([]);
        });

        it('returns merged progress when localStorage contains valid JSON', () => {
            const validData = {
                completedSegments: ['1-1-1-1'],
                meditation: {
                    currentLevel: 2,
                    currentDay: 5,
                    processIndex: 0,
                    streakDays: 3,
                    lastCompleted: '2023-10-01',
                }
            };
            localStorage.setItem(STORAGE_KEY, JSON.stringify(validData));

            const progress = getLearningProgress();
            expect(progress.completedSegments).toEqual(['1-1-1-1']);
            expect(progress.meditation.currentLevel).toBe(2);
        });

        it('returns default progress when localStorage contains invalid JSON', () => {
            // This is the specific edge case testing
            localStorage.setItem(STORAGE_KEY, 'invalid-json-data {');

            const progress = getLearningProgress();

            expect(progress).toBeDefined();
            expect(progress.prelims).toBeNull();
            expect(progress.completedSegments).toEqual([]);
            expect(progress.meditation.currentLevel).toBe(1); // Default is 1
        });
    });
});
