import RestController from './RestController.mts';

class FeedController extends RestController {
  // Health Check
  public healthCheck = async (): Promise<unknown> => {
    const response = await this._httpRequest.get<unknown>('/health');
    return response.data;
  };

  // Feed Domain
  public getHomeFeed = async (page: number = 1, limit: number = 20): Promise<unknown> => {
    const response = await this._httpRequest.get<unknown>(`/api/feed/home?page=${page}&limit=${limit}`);
    return response.data;
  };

  public getJourneyTimeline = async (journeyId: string, page: number = 1, limit: number = 20): Promise<unknown> => {
    const response = await this._httpRequest.get<unknown>(`/api/feed/journey/${journeyId}?page=${page}&limit=${limit}`);
    return response.data;
  };

  public getUserFeed = async (userId: string, page: number = 1, limit: number = 20): Promise<unknown> => {
    const response = await this._httpRequest.get<unknown>(`/api/feed/user/${userId}?page=${page}&limit=${limit}`);
    return response.data;
  };

  public getHashtagFeed = async (hashtag: string, page: number = 1, limit: number = 20): Promise<unknown> => {
    const response = await this._httpRequest.get<unknown>(`/api/feed/hashtag/${hashtag}?page=${page}&limit=${limit}`);
    return response.data;
  };

  public refreshFeed = async (): Promise<unknown> => {
    const response = await this._httpRequest.post<unknown>('/api/feed/refresh', {});
    return response.data;
  };
}

export default FeedController;
