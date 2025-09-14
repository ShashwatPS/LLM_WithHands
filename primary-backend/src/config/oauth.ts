import dotenv from "dotenv";

dotenv.config();

export const OAUTH_CONFIG = {
  atlassian: {
    clientId: process.env.ATLASSIAN_CLIENT_ID!,
    clientSecret: process.env.ATLASSIAN_SECRET!,
    tokenUrl:
      process.env.ATLASSIAN_TOKEN_URL ||
      "https://auth.atlassian.com/oauth/token",
    redirectUri: process.env.ATLASSIAN_REDIRECT_URI!,
  },
  slack: {
    clientId: process.env.SLACK_CLIENT_ID!,
    clientSecret: process.env.SLACK_CLIENT_SECRET!,
    tokenUrl:
      process.env.SLACK_TOKEN_URL || "https://slack.com/api/oauth.v2.access",
    redirectUri: process.env.SLACK_REDIRECT_URI!,
  },
  github: {
    clientId: process.env.GITHUB_CLIENT_ID!,
    clientSecret: process.env.GITHUB_CLIENT_SECRET!,
    tokenUrl:
      process.env.GITHUB_TOKEN_URL ||
      "https://github.com/login/oauth/access_token",
    redirectUri: process.env.GITHUB_REDIRECT_URI!,
  },
  figma: {
    clientId: process.env.FIGMA_CLIENT_ID!,
    clientSecret: process.env.FIGMA_CLIENT_SECRET!,
    tokenUrl:
      process.env.FIGMA_TOKEN_URL || "https://api.figma.com/v1/oauth/token",
    redirectUri: process.env.FIGMA_REDIRECT_URI!,
  },
  notion: {
    clientId: process.env.NOTION_CLIENT_ID!,
    clientSecret: process.env.NOTION_CLIENT_SECRET!,
    tokenUrl:
      process.env.NOTION_TOKEN_URL || "https://api.notion.com/v1/oauth/token",
    redirectUri: process.env.NOTION_REDIRECT_URI!,
  },
  google: {
    clientId: process.env.GOOGLE_CLIENT_ID!,
    clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
    tokenUrl:
      process.env.GOOGLE_TOKEN_URL || "https://oauth2.googleapis.com/token",
    redirectUri: process.env.GOOGLE_REDIRECT_URI!,
  },
};
