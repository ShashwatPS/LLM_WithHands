import { OAUTH_CONFIG } from "../../config/oauth";
import { TokenData } from "../../interfaces/services";

export const handleAtlassianOAuth = async (
  code: string
): Promise<TokenData> => {
  const config = OAUTH_CONFIG.atlassian;
  const tokenRequestData = {
    grant_type: "authorization_code",
    client_id: config.clientId,
    client_secret: config.clientSecret,
    code: code,
    redirect_uri: config.redirectUri,
  };

  const response = await fetch(config.tokenUrl, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      Accept: "application/json",
    },
    body: new URLSearchParams(tokenRequestData),
  });

  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(
      errorData.error_description || "Atlassian token exchange failed"
    );
  }

  const tokens = await response.json();

  return {
    accessToken: tokens.access_token,
    refreshToken: tokens.refresh_token,
    tokenType: tokens.token_type,
    expiresIn: tokens.expires_in,
    scope: tokens.scope,
    expiresAt: Date.now() + tokens.expires_in * 1000,
  };
};
