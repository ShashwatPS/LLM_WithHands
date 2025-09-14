import { getAuthId } from "./supabaseAuth";

export const handleIntegrationConnect = async (integrationName: string) => {
  const authUserId = await getAuthId();

  if (integrationName === "atlassian") {
    const stateParam = integrationName;
    const authUrl = `https://auth.atlassian.com/authorize?audience=api.atlassian.com&client_id=${process.env.NEXT_PUBLIC_ATLASSIAN_CLIENT_ID}&scope=read%3Ame%20read%3Aaccount%20read%3Ajira-work%20write%3Ajira-work%20read%3Ajira-user%20read%3Asprint%3Ajira-software%20read%3Aboard-scope%3Ajira-software%20read%3Aissue-type%3Ajira%20read%3Aproject%3Ajira%20read%3Afield%3Ajira%20read%3Astatus%3Ajira%20read%3Apriority%3Ajira%20read%3Aresolution%3Ajira%20read%3Acomment%3Ajira%20write%3Acomment%3Ajira%20read%3Aconfluence-content.all%20write%3Aconfluence-content%20read%3Aconfluence-space.summary%20write%3Aconfluence-file%20read%3Aconfluence-user&redirect_uri=${process.env.NEXT_PUBLIC_ATLASSIAN_REDIRECT_URI}&state=${stateParam}&response_type=code&prompt=consent`;
    window.location.href = authUrl;
  } else if (integrationName === "slack") {
    const slackRedirectUri = process.env.NEXT_PUBLIC_SLACK_REDIRECT_URI || "";
    const authUrl = `https://slack.com/oauth/v2/authorize?client_id=${process.env.NEXT_PUBLIC_SLACK_CLIENT_ID}&user_scope=channels:history,channels:read,groups:history,groups:read,im:history,im:read,mpim:history,mpim:read,search:read,team:read,users:read,users:read.email,chat:write&redirect_uri=${slackRedirectUri}`;
    window.location.href = authUrl;
  } else if (integrationName === "github") {
    const authUrl = `https://github.com/login/oauth/authorize?client_id=${process.env.NEXT_PUBLIC_GITHUB_CLIENT_ID}&redirect_uri=${process.env.NEXT_PUBLIC_GITHUB_REDIRECT_URI}&scope=repo%20public_repo`;
    window.location.href = authUrl;
  } else if (integrationName === "figma") {
    const stateParam = integrationName + "_" + authUserId;
    const authUrl = `https://www.figma.com/oauth?client_id=${process.env.NEXT_PUBLIC_FIGMA_CLIENT_ID}&redirect_uri=${process.env.NEXT_PUBLIC_FIGMA_REDIRECT_URI}&scope=file_read%20file_comments:write&response_type=code&state=${stateParam}`;
    window.location.href = authUrl;
  } else if (integrationName === "notion") {
    const stateParam = integrationName + "_" + authUserId;
    const authUrl = `https://api.notion.com/v1/oauth/authorize?client_id=${process.env.NEXT_PUBLIC_NOTION_CLIENT_ID}&redirect_uri=${process.env.NEXT_PUBLIC_NOTION_REDIRECT_URI}&response_type=code&owner=user&scope=read%20update&state=${stateParam}`;
    window.location.href = authUrl;
  } else if (integrationName === "google") {
    const stateParam = integrationName + "_" + authUserId;
    const googleRedirectURL = process.env.NEXT_PUBLIC_GOOGLE_REDIRECT_URI!;

    const scopes = [
      "https://www.googleapis.com/auth/drive.readonly",
      "https://www.googleapis.com/auth/drive.file",
      "https://www.googleapis.com/auth/gmail.readonly",
      "https://www.googleapis.com/auth/gmail.send",
      "https://www.googleapis.com/auth/calendar",
    ].join(" ");

    const authUrl =
      `https://accounts.google.com/o/oauth2/v2/auth` +
      `?client_id=${process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID}` +
      `&redirect_uri=${encodeURIComponent(googleRedirectURL)}` +
      `&response_type=code` +
      `&scope=${encodeURIComponent(scopes)}` +
      `&state=${stateParam}` +
      `&access_type=offline`;
    window.location.href = authUrl;
  } else {
    console.log(`Connecting to ${integrationName} (not implemented)`);
  }
};
