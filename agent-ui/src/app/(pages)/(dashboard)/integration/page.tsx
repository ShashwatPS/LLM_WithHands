"use client";

import { useState, useEffect } from "react";
import { Settings, Plus, X, ExternalLink, Loader2 } from "lucide-react";
import { Button } from "@/app/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/app/components/ui/card";
import { Badge } from "@/app/components/ui/badge";
import { cn } from "@/lib/utils";
import { supabase } from "@/utils/supabaseClient";
import slack from "../../../assets/slack.png";
import jira from "../../../assets/jira.png";
import figma from "../../../assets/figma.png";
import github from "../../../assets/github2.png";
import salesforce from "../../../assets/salesforce2.png";
import google from "../../../assets/google.png";
import notion from "../../../assets/notion.png";
import Image from "next/image";
import { handleIntegrationConnect } from "@/utils/integrations";

import { StaticImageData } from "next/image";

interface Integration {
  id: number;
  name: string;
  display_name: string;
  description: string;
  logo: StaticImageData;
  category: string;
  is_active: boolean;
  isConnected: boolean;
  status: "active" | "inactive" | "error";
  features: string[];
  redirectUri?: string;
  userIntegrationId?: number;
}

const logoMap: Record<string, StaticImageData> = {
  google: google,
  atlassian: jira,
  slack: slack,
  github: github,
  figma: figma,
  salesforce: salesforce,
  notion: notion,
};

export default function IntegrationPage() {
  const [filter, setFilter] = useState<string>("all");
  const [searchTerm, setSearchTerm] = useState("");
  const [integrations, setIntegrations] = useState<Integration[]>([]);
  const [categories, setCategories] = useState<string[]>(["all"]);
  const [loading, setLoading] = useState(true);
  const [disconnecting, setDisconnecting] = useState<string | null>(null);

  const handleDisconnect = async (integrationName : string ,providerId: number) => {
    try {
      setDisconnecting(integrationName);
      const session = await supabase.auth.getSession();
      const accessToken = session.data.session?.access_token;
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_BACKEND_URL}/backend/user/deleteIntegration?integrationId=${providerId}`,
        {
          method: "DELETE",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${accessToken}`,
          },
        }
      );
      if (!response.ok) {
        throw new Error(`Error disconnecting integration: ${response.statusText}`);
      }
      fetchIntegrations();
      setDisconnecting(null);
    } catch (error) {
      console.error("Error disconnecting integration:", error);
    }
  };

  
  const fetchIntegrations = async () => {
    try {
      const session = await supabase.auth.getSession();
      const accessToken = session.data.session?.access_token;
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_BACKEND_URL}/backend/user/integrations`,
        {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${accessToken}`,
          },
        }
      );
      const data = await response.json();
      setCategories(data.categories);
      setIntegrations(data.integrations);
      setLoading(false);
    } catch (error) {
      console.error("Error fetching tokens:", error);
    }
  };

  useEffect(() => {
    fetchIntegrations();
  }, []);

  const filteredIntegrations = integrations.filter(integration => {
    const matchesFilter = filter === "all" || integration.category === filter;
    const matchesSearch =
      integration.display_name
        .toLowerCase()
        .includes(searchTerm.toLowerCase()) ||
      integration.description.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesFilter && matchesSearch;
  });

  const handleConnect = async (integrationName: string) => {
    await handleIntegrationConnect(integrationName);
  };


  const getStatusColor = (status: string) => {
    switch (status) {
      case "active":
        return "bg-green-500";
      case "error":
        return "bg-red-500";
      default:
        return "bg-gray-500";
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case "active":
        return "Connected";
      case "error":
        return "Error";
      default:
        return "Disconnected";
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="flex items-center space-x-2">
          <Loader2 className="w-6 h-6 animate-spin text-white" />
          <span className="text-white">Loading integrations...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-black p-10">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center space-x-3 mb-4">
            <div className="w-10 h-10 bg-gradient-to-br from-gray-600 to-gray-800 rounded-xl flex items-center justify-center">
              <Settings className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-white">Integrations</h1>
              <p className="text-gray-400">
                Connect your favorite tools and services
              </p>
            </div>
          </div>

          {/* Filters and Search */}
          <div className="flex flex-col sm:flex-row gap-4 items-center justify-between">
            <div className="flex flex-wrap gap-2">
              {categories.map(category => (
                <Button
                  key={category}
                  variant={filter === category ? "default" : "outline"}
                  size="sm"
                  onClick={() => setFilter(category)}
                  className={cn(
                    "rounded-full capitalize",
                    filter === category
                      ? "bg-gray-700 hover:bg-gray-600 text-white"
                      : "border-gray-700 bg-gray-800/50 hover:bg-gray-700/50 text-gray-300"
                  )}
                >
                  {category}
                </Button>
              ))}
            </div>
            <div className="relative">
              <input
                type="text"
                placeholder="Search integrations..."
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                className="px-4 py-2 bg-gray-900/50 border border-gray-700/50 rounded-xl text-white placeholder-gray-400 focus:ring-2 focus:ring-gray-500/50 focus:border-gray-500/50 w-64"
              />
            </div>
          </div>
        </div>

        {/* Integration Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredIntegrations.map(integration => (
            <Card
              key={integration.id}
              className={cn(
                "bg-gray-900/50 border-gray-800/50 backdrop-blur-sm hover:border-gray-700/50 transition-all duration-300 group relative overflow-hidden",
                integration.isConnected &&
                  "ring-1 ring-blue-500/20 shadow-lg shadow-blue-500/5"
              )}
            >
              {/* Status Indicator */}
              <div className="absolute top-4 right-4">
                <div className="flex items-center space-x-2">
                  <div
                    className={cn(
                      "w-3 h-3 rounded-full",
                      getStatusColor(integration.status),
                      integration.status === "active" && "animate-pulse"
                    )}
                  />
                  <Badge
                    variant={integration.isConnected ? "default" : "secondary"}
                    className={cn(
                      "text-xs",
                      integration.isConnected
                        ? integration.status === "error"
                          ? "bg-red-600/20 text-red-400 border-red-500/50"
                          : "bg-green-600/20 text-green-400 border-green-500/50"
                        : "bg-gray-700/50 text-gray-400 border-gray-600/50"
                    )}
                  >
                    {getStatusText(integration.status)}
                  </Badge>
                </div>
              </div>

              <CardHeader className="pb-1">
                <div className="flex items-start space-x-4">
                  <div className="w-12 h-12 bg-gradient-to-br from-gray-700 to-gray-800 rounded-xl flex items-center justify-center border border-gray-700/50 group-hover:border-gray-600/50 transition-colors overflow-hidden">
                    <Image
                      src={logoMap[integration.name]}
                      alt={`${integration.display_name} logo`}
                      width={32}
                      height={32}
                      className="w-8 h-8 object-contain"
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <CardTitle className="text-white text-lg mb-1">
                      {integration.display_name}
                    </CardTitle>
                    <Badge
                      variant="outline"
                      className="text-xs border-gray-700 text-gray-400"
                    >
                      {integration.category}
                    </Badge>
                  </div>
                </div>
              </CardHeader>

              <CardContent className="space-y-4">
                <p className="text-gray-400 text-sm leading-relaxed">
                  {integration.description}
                </p>

                {/* Features */}
                {integration.features && integration.features.length > 0 && (
                  <div className="space-y-2">
                    <h4 className="text-sm font-medium text-gray-300">
                      Features:
                    </h4>
                    <div className="flex flex-wrap gap-1">
                      {integration.features.map((feature, index) => (
                        <Badge
                          key={index}
                          variant="outline"
                          className="text-xs border-gray-700/50 bg-gray-800/30 text-gray-400"
                        >
                          {feature}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}

                {/* Action Buttons */}
                <div className="flex space-x-2 pt-2">
                  {!integration.is_active ? (
                    <Button
                      variant="outline"
                      size="sm"
                      className="flex-1 border-orange-500/50 bg-orange-500/10 text-orange-400 hover:bg-orange-500/20 hover:border-orange-500 cursor-not-allowed"
                      disabled
                    >
                      <div className="flex items-center justify-center space-x-2">
                        <div className="w-2 h-2 bg-orange-400 rounded-full animate-pulse" />
                        <span>Coming Soon</span>
                      </div>
                    </Button>
                  ) : (
                    <>
                      {integration.isConnected ? (
                        <>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleDisconnect(integration.name, integration.id )}
                            disabled={disconnecting === integration.name}
                            className="flex-1 border-gray-500/50 text-red-400 bg-gray-700/50 text-white"
                          >
                            {disconnecting === integration.name ? (
                              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                            ) : (
                              <X className="w-4 h-4 mr-2" />
                            )}
                            Disconnect
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            className="border-gray-700 bg-gray-700/50 text-white"
                          >
                            <ExternalLink className="w-4 h-4" />
                          </Button>
                        </>
                      ) : (
                        <Button
                          onClick={() => handleConnect(integration.name)}
                          className="flex-1 bg-blue-600 hover:bg-blue-700 text-white"
                          size="sm"
                        >
                          <Plus className="w-4 h-4 mr-2" />
                          Connect
                        </Button>
                      )}
                    </>
                  )}
                </div>
              </CardContent>

              {/* Hover Effect */}
              <div className="absolute inset-0 bg-gradient-to-r from-blue-600/5 to-purple-600/5 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none" />
            </Card>
          ))}
        </div>

        {filteredIntegrations.length === 0 && (
          <div className="text-center py-12">
            <div className="w-16 h-16 bg-gray-800 rounded-full flex items-center justify-center mx-auto mb-4">
              <Settings className="w-8 h-8 text-gray-400" />
            </div>
            <h3 className="text-xl font-semibold text-white mb-2">
              No Integrations Found
            </h3>
            <p className="text-gray-400">
              Try adjusting your search or filter criteria.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
