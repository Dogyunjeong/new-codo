import { HttpRequest, type IRequest } from '@base/shared-utils';

/** Base for the controllers that call the backend services over HTTP. */
abstract class RestController {
  protected readonly _httpRequest: IRequest;

  constructor({ baseURL, httpRequest }: { baseURL: string; httpRequest?: IRequest }) {
    httpRequest?.setBaseUrl(baseURL);
    this._httpRequest = httpRequest || new HttpRequest({ baseURL });
  }

  public setBaseUrl = (baseUrl: string): void => {
    this._httpRequest.setBaseUrl(baseUrl);
  };

  public setAccessToken = (accessToken: string): void => {
    this._httpRequest.setAccessToken(accessToken);
  };
}

export default RestController;
