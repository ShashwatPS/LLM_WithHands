import { OAUTH_CONFIG } from "../../config/oauth";
import { TokenData } from "../../interfaces/services";

export const handleSlackOAuth = async (code: string): Promise<TokenData> => {
    const config = OAUTH_CONFIG.slack;

    const tokenRequestData = {
        client_id: config.clientId,
        client_secret: config.clientSecret,
        code: code,
        redirect_uri: config.redirectUri
    };

    const response = await fetch(config.tokenUrl, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
            'Accept': 'application/json'
        },
        body: new URLSearchParams(tokenRequestData)
    });

    if (!response.ok) {
        const errorData = await response.json();
        console.error('Slack token exchange failed:', errorData);
        throw new Error(errorData.error || 'Slack token exchange failed');
    }

    const tokens = await response.json();

    if (!tokens.ok) {
        console.error('Slack OAuth error response:', tokens);
        throw new Error(tokens.error || 'Slack token exchange failed');
    }

    if (!tokens.authed_user.access_token) {
        throw new Error('No access token received from Slack');
    }

    return {
        accessToken: tokens.authed_user.access_token,
        refreshToken: tokens.authed_user.refresh_token || null,
        tokenType: tokens.authed_user.token_type || 'bearer',
        expiresIn: tokens.authed_user.expires_in || 43200,
        scope: tokens.authed_user.scope,
        expiresAt: Date.now() + ((tokens.expires_in || 43200) * 1000)
    };
};