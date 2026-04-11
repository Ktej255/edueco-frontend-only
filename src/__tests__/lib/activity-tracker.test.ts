import { logActivity } from '../../../src/lib/activity-tracker';
import api from '../../../src/lib/api';

// Mock the api module
jest.mock('../../../src/lib/api', () => ({
  __esModule: true,
  default: {
    post: jest.fn(),
  },
}));

describe('logActivity', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should log activity successfully without details', async () => {
    (api.post as jest.Mock).mockResolvedValueOnce({});

    await logActivity('test_action');

    expect(api.post).toHaveBeenCalledTimes(1);
    expect(api.post).toHaveBeenCalledWith('/analytics/events', {
      event_type: 'test_action',
      event_data: {},
    });
  });

  it('should log activity successfully with details', async () => {
    (api.post as jest.Mock).mockResolvedValueOnce({});

    await logActivity('test_action', 'some details');

    expect(api.post).toHaveBeenCalledTimes(1);
    expect(api.post).toHaveBeenCalledWith('/analytics/events', {
      event_type: 'test_action',
      event_data: { details: 'some details' },
    });
  });

  it('should handle API errors and call console.error', async () => {
    const error = new Error('API Error');
    (api.post as jest.Mock).mockRejectedValueOnce(error);

    const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});

    await logActivity('test_action', 'some details');

    expect(api.post).toHaveBeenCalledTimes(1);
    expect(consoleErrorSpy).toHaveBeenCalledTimes(1);
    expect(consoleErrorSpy).toHaveBeenCalledWith('Failed to log activity', error);

    consoleErrorSpy.mockRestore();
  });
});
