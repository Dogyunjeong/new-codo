import RestController from './RestController.mts';

class PostController extends RestController {
  // Health Check
  public healthCheck = async (): Promise<unknown> => {
    const response = await this._httpRequest.get<unknown>('/health');
    return response.data;
  };

  // Post Domain
  public getRecentPosts = async (): Promise<unknown> => {
    // v0.1 preferred route, then the legacy one
    const response = await this._httpRequest
      .get<unknown>('/api/posts')
      .catch(() => this._httpRequest.get<unknown>('/api/posts/recent'));
    return response.data;
  };

  public getUserPosts = async (userId: string): Promise<unknown> => {
    const response = await this._httpRequest.get<unknown>(`/api/posts/user/${userId}`);
    return response.data;
  };

  public getJourneyPosts = async (journeyId: string): Promise<unknown> => {
    const response = await this._httpRequest.get<unknown>(`/api/posts/journey/${journeyId}`);
    return response.data;
  };

  public getPost = async (postId: string): Promise<unknown> => {
    const response = await this._httpRequest.get<unknown>(`/api/posts/${postId}`);
    return response.data;
  };

  public searchPostsByHashtag = async (hashtag: string): Promise<unknown> => {
    const response = await this._httpRequest.get<unknown>(`/api/posts/hashtag/${hashtag}`);
    return response.data;
  };

  public createPost = async (postData: any): Promise<unknown> => {
    const response = await this._httpRequest.post<unknown>('/api/posts', postData);
    return response.data;
  };

  public updatePost = async (postId: string, postData: any): Promise<unknown> => {
    const response = await this._httpRequest.put<unknown>(`/api/posts/${postId}`, postData);
    return response.data;
  };

  public deletePost = async (postId: string): Promise<unknown> => {
    const response = await this._httpRequest.delete<unknown>(`/api/posts/${postId}`);
    return response.data;
  };

  // Media Domain
  public uploadMedia = async (mediaData: any): Promise<unknown> => {
    const response = await this._httpRequest.post<unknown>('/api/media/upload', mediaData);
    return response.data;
  };

  public getMedia = async (mediaId: string): Promise<unknown> => {
    const response = await this._httpRequest.get<unknown>(`/api/media/${mediaId}`);
    return response.data;
  };

  public deleteMedia = async (mediaId: string): Promise<unknown> => {
    const response = await this._httpRequest.delete<unknown>(`/api/media/${mediaId}`);
    return response.data;
  };

  // Interaction Domain, each with the legacy route as a fallback
  public getPostComments = async (postId: string): Promise<unknown> => {
    const { data } = await this._httpRequest
      .get<any>(`/api/posts/${postId}/comments`)
      .catch(() => this._httpRequest.get<any>(`/api/interactions/posts/${postId}/comments`));
    const items = data?.items || data?.comments || [];
    return { items, comments: items, pagination: data?.pagination };
  };

  public getPostLikes = async (postId: string): Promise<unknown> => {
    const { data } = await this._httpRequest
      .get<any>(`/api/posts/${postId}/likes`)
      .catch(() => this._httpRequest.get<any>(`/api/interactions/posts/${postId}/likes`));
    const items = (Array.isArray(data) ? data : data?.items) || [];
    return { items, likes: items, pagination: data?.pagination };
  };

  public getUserLikes = async (userId: string): Promise<unknown> => {
    const response = await this._httpRequest.get<unknown>(`/api/interactions/users/${userId}/likes`);
    return response.data;
  };

  public addComment = async (postId: string, commentData: any): Promise<unknown> => {
    const response = await this._httpRequest
      .post<unknown>(`/api/posts/${postId}/comments`, commentData)
      .catch(() =>
        this._httpRequest.post<unknown>(`/api/interactions/posts/${postId}/comments`, commentData),
      );
    return response.data;
  };

  public likePost = async (postId: string, userId: string): Promise<unknown> => {
    const response = await this._httpRequest
      .post<unknown>(`/api/posts/${postId}/like`, { userId })
      .catch(() =>
        this._httpRequest.post<unknown>(`/api/interactions/posts/${postId}/like`, { userId }),
      );
    return response.data;
  };

  public unlikePost = async (postId: string, userId: string): Promise<unknown> => {
    const config = { data: { userId } };
    const response = await this._httpRequest
      .delete<unknown>(`/api/posts/${postId}/like`, config)
      .catch(() =>
        this._httpRequest.delete<unknown>(`/api/interactions/posts/${postId}/like`, config),
      );
    return response.data;
  };
}

export default PostController;
