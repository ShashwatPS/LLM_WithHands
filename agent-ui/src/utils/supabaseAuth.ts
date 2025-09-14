import { supabase } from "./supabaseClient";

export const getAuthId = async () => {
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      console.log("Authenticated user:", user);
      return user?.id || null;
    } catch (error) {
      console.error("Error fetching user ID:", error);
      return null;
    }
  };

export const getAccessToken = async () => {
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      console.log("Current session:", session);
      return session?.access_token || null;
    } catch (error) {
      console.error("Error fetching access token:", error);
      return null;
    }
  };