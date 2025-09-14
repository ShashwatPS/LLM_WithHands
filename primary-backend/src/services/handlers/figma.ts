import { OAUTH_CONFIG } from "../../config/oauth";
import { TokenData } from "../../interfaces/services";

export const handleFigmaOAuth = async (code: string): Promise<TokenData> => {
    const config = OAUTH_CONFIG.figma;
    const tokenRequestData = {
        client_id: config.clientId,
        client_secret: config.clientSecret,
        code: code,
        redirect_uri: config.redirectUri,
        grant_type: 'authorization_code'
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
        throw new Error(errorData.error_description || 'Figma token exchange failed');
    }

    const tokens = await response.json();

    return {
        accessToken: tokens.access_token,
        refreshToken: tokens.refresh_token || null,
        tokenType: tokens.token_type || 'bearer',
        expiresIn: tokens.expires_in || 7200,
        scope: tokens.scope || '',
        expiresAt: Date.now() + ((tokens.expires_in || 7200) * 1000)
    };
};
