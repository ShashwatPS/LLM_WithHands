"use client";

import { useState, useEffect } from "react";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/app/components/ui/card";
import { Button } from "@/app/components/ui/button";
import {
  Shield,
  CheckCircle,
  AlertCircle,
  RefreshCw,
  ArrowRight,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { supabase } from "@/utils/supabaseClient";

type AuthState = "idle" | "getting" | "code_received" | "complete" | "error";

export default function AuthPage() {
  const [authState, setAuthState] = useState<AuthState>("idle");
  const [error, setError] = useState<string | null>(null);
  const [integrationName, setIntegrationName] = useState<string>("");
  const router = useRouter();

  useEffect(() => {
    const handleAuth = async () => {
      setAuthState("getting");
      const urlParams = new URLSearchParams(window.location.search);
      const code = urlParams.get("code");
      const stateParam = urlParams.get("state") || urlParams.get("integration");

      if (!stateParam) {
        setError("Missing integration state in URL");
        setAuthState("error");
        return;
      }

      const integration = stateParam.split("_")[0];
      const formattedIntegration =
        integration.charAt(0).toUpperCase() + integration.slice(1).toLowerCase();
      setIntegrationName(formattedIntegration);

      if (!code) {
        setError("Missing authorization code in URL");
        setAuthState("error");
        return;
      }

      setAuthState("code_received");

      const session = await supabase.auth.getSession();
      const accessToken = session.data.session?.access_token;
      if (!accessToken) {
        setError("No access token found in session");
        setAuthState("error");
        return;
      }

      console.log(`Exchanging code for tokens for `, formattedIntegration);

      const response = await fetch(
        `${process.env.NEXT_PUBLIC_BACKEND_URL}/backend/auth/tokens`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${accessToken}`,
          },
          body: JSON.stringify({
            code,
            state: formattedIntegration,
          }),
        }
      );

      if (!response.ok) {
        const errorData = await response.json();
        setError(errorData.error || "Failed to exchange code for tokens");
        setAuthState("error");
        return;
      }

      setAuthState("complete");

      setTimeout(() => {
        router.push("/integration");
      }, 2000);
    };

    handleAuth();
  }, [router]);

  const getStepStatus = (step: number) => {
    const stepStates = {
      1: ["getting", "idle"],
      2: ["code_received"],
      3: ["complete"],
    };

    const currentStepStates = stepStates[step as keyof typeof stepStates];

    if (currentStepStates.includes(authState)) {
      return "current";
    } else if (step < getCurrentStep()) {
      return "completed";
    } else {
      return "pending";
    }
  };

  const getCurrentStep = () => {
    switch (authState) {
      case "idle":
      case "getting":
        return 1;
      case "code_received":
        return 2;
      case "complete":
        return 3;
      default:
        return 1;
    }
  };

  return (
    <div className="min-h-screen bg-black p-4">
      <div className="max-w-2xl mx-auto pt-20">
        <Card className="bg-gray-900/50 border-gray-800/50 backdrop-blur-sm shadow-2xl">
          <CardHeader className="border-b border-gray-800/50 pb-6">
            <div className="flex items-center justify-center mb-4">
              <div className="w-16 h-16 bg-gradient-to-br from-gray-600 to-gray-800 rounded-2xl flex items-center justify-center shadow-lg">
                <Shield className="w-8 h-8 text-white" />
              </div>
            </div>
            <CardTitle className="text-3xl font-bold text-white text-center">
              {integrationName} Integration
            </CardTitle>
            <CardDescription className="text-gray-400 text-center text-lg">
              {authState === "idle" && "Initializing connection..."}
              {authState === "getting" && "Processing authorization..."}
              {authState === "code_received" &&
                "Authorization code received, exchanging tokens..."}
              {authState === "complete" &&
                "Integration completed successfully!"}
              {authState === "error" && "Authentication failed"}
            </CardDescription>
          </CardHeader>

          <div className="p-8">
            {/* Progress Steps */}
            <div className="space-y-6 mb-8">
              {/* Step 1: Getting auth code */}
              <div className="flex items-center gap-4">
                <div
                  className={`rounded-full p-3 shadow-lg ${
                    getStepStatus(1) === "completed"
                      ? "bg-green-600/20 border border-green-500/50"
                      : getStepStatus(1) === "current"
                      ? "bg-gray-700"
                      : "bg-gray-800"
                  }`}
                >
                  {getStepStatus(1) === "current" ? (
                    <div className="h-6 w-6 rounded-full border-2 border-t-transparent border-blue-400 animate-spin"></div>
                  ) : getStepStatus(1) === "completed" ? (
                    <CheckCircle className="h-6 w-6 text-green-400" />
                  ) : (
                    <span className="flex h-6 w-6 items-center justify-center text-gray-500 font-bold text-sm">
                      1
                    </span>
                  )}
                </div>
                <div className="flex-1">
                  <p className="text-base font-semibold text-gray-200">
                    Authorization Code
                  </p>
                  <p className="text-sm text-gray-400">
                    Received from {integrationName} OAuth
                  </p>
                </div>
              </div>

              {/* Step 2: Exchange for tokens */}
              <div className="flex items-center gap-4">
                <div
                  className={`rounded-full p-3 shadow-lg ${
                    getStepStatus(2) === "completed"
                      ? "bg-green-600/20 border border-green-500/50"
                      : getStepStatus(2) === "current"
                      ? "bg-gray-700"
                      : "bg-gray-800"
                  }`}
                >
                  {getStepStatus(2) === "current" ? (
                    <div className="h-6 w-6 rounded-full border-2 border-t-transparent border-blue-400 animate-spin"></div>
                  ) : getStepStatus(2) === "completed" ? (
                    <CheckCircle className="h-6 w-6 text-green-400" />
                  ) : (
                    <span className="flex h-6 w-6 items-center justify-center text-gray-500 font-bold text-sm">
                      2
                    </span>
                  )}
                </div>
                <div className="flex-1">
                  <p className="text-base font-semibold text-gray-200">
                    Token Exchange
                  </p>
                  <p className="text-sm text-gray-400">
                    Converting code to access tokens
                  </p>
                </div>
              </div>

              {/* Step 3: Integration Ready (was previously step 4) */}
              <div className="flex items-center gap-4">
                <div
                  className={`rounded-full p-3 shadow-lg ${
                    getStepStatus(3) === "completed"
                      ? "bg-green-600/20 border border-green-500/50"
                      : getStepStatus(3) === "current"
                      ? "bg-gray-700"
                      : "bg-gray-800"
                  }`}
                >
                  {getStepStatus(3) === "current" ? (
                    <RefreshCw className="h-6 w-6 text-blue-400 animate-spin" />
                  ) : getStepStatus(3) === "completed" ? (
                    <CheckCircle className="h-6 w-6 text-green-400" />
                  ) : (
                    <span className="flex h-6 w-6 items-center justify-center text-gray-500 font-bold text-sm">
                      3
                    </span>
                  )}
                </div>
                <div className="flex-1">
                  <p className="text-base font-semibold text-gray-200">
                    Integration Ready
                  </p>
                  <p className="text-sm text-gray-400">
                    Redirecting to integrations page
                  </p>
                </div>
              </div>
            </div>

            {/* Error Display */}
            {error && (
              <div className="mb-8 rounded-lg bg-red-900/30 p-4 border border-red-700/50 shadow-lg">
                <div className="flex items-start">
                  <AlertCircle className="h-5 w-5 text-red-400 mt-0.5 mr-3 flex-shrink-0" />
                  <div>
                    <h3 className="text-sm font-medium text-red-300 mb-1">
                      Authentication Error
                    </h3>
                    <p className="text-sm text-red-400">{error}</p>
                  </div>
                </div>
              </div>
            )}

            {/* Action Buttons */}
            <div className="flex gap-4">
              {authState === "complete" && (
                <Button
                  onClick={() => router.push("/integration")}
                  className="bg-blue-600 hover:bg-blue-700 text-white border-none shadow-lg flex-1"
                >
                  <ArrowRight className="w-4 h-4 mr-2" />
                  Continue to Integrations
                </Button>
              )}
              {authState === "error" && (
                <Button
                  onClick={() => router.push("/integration")}
                  variant="outline"
                  className="border-gray-700 text-gray-300 hover:bg-gray-700/50 flex-1"
                >
                  Back to Integrations
                </Button>
              )}
              {(authState === "idle" ||
                authState === "getting" ||
                authState === "code_received") && (
                <Button
                  disabled
                  className="bg-gray-700/50 text-gray-400 flex-1 cursor-not-allowed"
                >
                  <div className="h-4 w-4 mr-2 rounded-full border-2 border-t-transparent border-current animate-spin"></div>
                  Processing...
                </Button>
              )}
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
