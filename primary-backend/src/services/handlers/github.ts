import { OAUTH_CONFIG } from "../../config/oauth";
import { TokenData } from "../../interfaces/services";

export const handleGitHubOAuth = async (code: string): Promise<TokenData> => {
    const config = OAUTH_CONFIG.github;
    const tokenRequestData = {
        client_id: config.clientId,
        client_secret: config.clientSecret,
        code: code,
        redirect_uri: config.redirectUri,
    };

    const response = await fetch(config.tokenUrl, {
        method: "POST",
        headers: {
            Accept: "application/json",
            "Content-Type": "application/x-www-form-urlencoded",
        },
        body: new URLSearchParams(tokenRequestData),
    });

    if (!response.ok) {
        throw new Error("GitHub token exchange failed");
    }

    const tokens = await response.json();

    if (tokens.error) {
        throw new Error(tokens.error_description || "GitHub token exchange failed");
    }

    return {
        accessToken: tokens.access_token,
        refreshToken: tokens.refresh_token || null,
        tokenType: tokens.token_type || "bearer",
        expiresIn: tokens.expires_in || 28800, // GitHub default
        scope: tokens.scope || "",
        expiresAt: Date.now() + (tokens.expires_in || 28800) * 1000,
    };
};
