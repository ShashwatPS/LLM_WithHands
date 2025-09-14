import { Request, Response } from "express";
import { supabaseAdmin } from "../services/supabase";
import dotenv from "dotenv";
import { exchangeCodeForTokens } from "../services/tokenExchange";

dotenv.config();

export const getUserProfile = async (
  req: Request,
  res: Response
): Promise<any> => {
  try {
    const userId = req.user?.id;

    if (!userId) {
      return res.status(401).json({
        success: false,
        error: "Unauthorized",
      });
    }

    const { data, error } = await supabaseAdmin
      .from("users")
      .select("*")
      .eq("id", userId)
      .single();

    if (error) {
      console.error("Error fetching user profile:", error);
      return res.status(400).json({
        success: false,
        error: error.message,
      });
    }

    return res.status(200).json({
      success: true,
      data,
    });
  } catch (error: any) {
    console.error("Server error fetching user profile:", error);
    return res.status(500).json({
      success: false,
      error: "Internal server error",
    });
  }
};

export const getTokens = async (req: Request, res: Response): Promise<any> => {
  try {
    const { code, state } = req.body;
    const userId = req.user?.id;
    // Validate the presence of userId and code

    if (!userId || !code) {
      return res.status(401).json({
        success: false,
        error: "Unauthorized",
      });
    }

    await exchangeCodeForTokens(code, state, userId);

    return res.status(200).json({
      success: true,
      message: "Token exchange successful",
    });
  } catch (error: any) {
    console.error("Error exchanging code for tokens:", error);
    return res.status(500).json({
      success: false,
      error: "Internal server error",
    });
  }
};
