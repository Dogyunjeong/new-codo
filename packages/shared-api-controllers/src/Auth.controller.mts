import RestController from './RestController.mts';

interface ClientDetails {
  deviceId?: string;
  userAgent?: string;
  ipAddress?: string;
}

interface EmailCredentials extends ClientDetails {
  email: string;
  password: string;
}

interface SignupData extends EmailCredentials {
  name: string;
  username?: string;
}

interface OAuthData extends ClientDetails {
  idToken: string;
}

class AuthController extends RestController {
  // Health Check
  public healthCheck = async (): Promise<unknown> => {
    const response = await this._httpRequest.get<unknown>('/api/auth/health');
    return response.data;
  };

  // Email/Password Authentication
  public emailLogin = async (credentials: EmailCredentials): Promise<unknown> => {
    const response = await this._httpRequest.post<unknown>('/api/auth/login', credentials);
    return response.data;
  };

  // v0.1-compatible alias
  public login = async (credentials: EmailCredentials): Promise<unknown> => {
    return this.emailLogin(credentials);
  };

  // Email/Password Signup
  public emailSignup = async (signupData: SignupData): Promise<unknown> => {
    const response = await this._httpRequest.post<unknown>('/api/auth/signup', signupData);
    return response.data;
  };

  // v0.1-compatible alias
  public signup = async (signupData: SignupData): Promise<unknown> => {
    return this.emailSignup(signupData);
  };

  // OAuth Domain - Google Authentication
  public googleAuth = async (authData: OAuthData): Promise<unknown> => {
    const response = await this._httpRequest.post<unknown>('/api/auth/google', authData);
    return response.data;
  };

  // OAuth Domain - Apple Authentication
  public appleAuth = async (authData: OAuthData): Promise<unknown> => {
    const response = await this._httpRequest.post<unknown>('/api/auth/apple', authData);
    return response.data;
  };

  // Authentication Domain - Refresh Token
  public refreshToken = async (refreshToken: string): Promise<unknown> => {
    const response = await this._httpRequest.post<unknown>('/api/auth/refresh', { refreshToken });
    return response.data;
  };

  // Alias for refreshToken to maintain compatibility
  public refreshSession = async (data: { refreshToken: string; deviceId?: string }): Promise<any> => {
    const response = await this._httpRequest.post<unknown>('/api/auth/refresh', data);
    return response;
  };

  // Authentication Domain - Logout
  public logout = async (refreshToken: string): Promise<unknown> => {
    const response = await this._httpRequest.post<unknown>('/api/auth/logout', { refreshToken });
    return response.data;
  };

  // Authentication Domain - Verify Token
  public verifyToken = async (): Promise<unknown> => {
    const response = await this._httpRequest.get<unknown>('/api/auth/verify');
    return response.data;
  };

  // Authentication Domain - Get Current User
  public getCurrentUser = async (): Promise<unknown> => {
    const response = await this._httpRequest.get<unknown>('/api/auth/me');
    return response.data;
  };
}

export default AuthController;
