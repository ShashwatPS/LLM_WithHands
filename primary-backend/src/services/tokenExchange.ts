import { TokenData } from "../interfaces/services";
import { handleAtlassianOAuth } from "./handlers/atlassian";
import { handleSlackOAuth } from "./handlers/slack";
import { handleGitHubOAuth } from "./handlers/github";
import { handleFigmaOAuth } from "./handlers/figma";
import { storeTokensInDatabase } from "./storeIntegration";
import { handleNotionOAuth } from "./handlers/notion";
import { handleGoogleOauth } from "./handlers/google";

export const exchangeCodeForTokens = async (
    code: string,
    state: string | null,
    userId: string,
) => {
    try {
        let provider = state;
        
        if (!provider) {
            throw new Error('State parameter is missing or invalid');
        }

        let tokenData: TokenData;

        switch (provider.toLowerCase()) {
            case 'atlassian':
                tokenData = await handleAtlassianOAuth(code);
                break;
            case 'slack':
                tokenData = await handleSlackOAuth(code);
                break;
            case 'github':
                tokenData = await handleGitHubOAuth(code);
                break;
            case 'figma':
                tokenData = await handleFigmaOAuth(code);
                break;
            case 'notion':
                tokenData = await handleNotionOAuth(code);
                break;
            case 'google':
                tokenData = await handleGoogleOauth(code);
                break;
            default:
                throw new Error(`Unsupported OAuth provider: ${provider}`);
        }

        await storeTokensInDatabase(tokenData, provider.toLowerCase(), userId);

    } catch (err) {
        console.error('Token exchange error:', err);
    }
};

