"use client";

import { useEffect, useState } from "react";
import { Zap, Star, Crown, Sparkles, Check, Loader2 } from "lucide-react";
import { Button } from "@/app/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/app/components/ui/card";
import { supabase } from "@/utils/supabaseClient";
import { Badge } from "@/app/components/ui/badge";
import { cn } from "@/lib/utils";

interface BoostPlan {
  id: string;
  name: string;
  price: number;
  charms: number;
  description: string;
  features: string[];
  popular?: boolean;
  premium?: boolean;
  icon: React.ReactNode;
  stripePriceId: string;
  savings?: string;
}

const boostPlans: BoostPlan[] = [
  {
    id: "starter",
    name: "Starter Boost",
    price: 10,
    charms: 200,
    description: "Perfect for casual conversations and quick questions",
    features: [
      "200 conversation charms",
      "Standard response time",
      "Basic chat features",
      "24/7 availability",
    ],
    icon: <Zap className="w-6 h-6" />,
    stripePriceId: "price_1RbN9aPXsyehD25F2VXP032c",
  },
  {
    id: "pro",
    name: "Pro Boost",
    price: 50,
    charms: 1200,
    description: "Great for power users and extended conversations",
    features: [
      "1,200 conversation charms",
      "Priority response time",
      "Advanced chat features",
      "Extended context memory",
      "File upload support",
    ],
    popular: true,
    icon: <Star className="w-6 h-6" />,
    stripePriceId: "price_pro_50",
    savings: "Save 20%",
  },
  {
    id: "premium",
    name: "Premium Boost",
    price: 100,
    charms: 2800,
    description: "Ultimate package for intensive usage and teams",
    features: [
      "2,800 conversation charms",
      "Fastest response time",
      "All premium features",
      "Extended context memory",
      "File upload support",
      "Priority customer support",
    ],
    premium: true,
    icon: <Crown className="w-6 h-6" />,
    stripePriceId: "price_premium_100",
    savings: "Save 40%",
  },
];

export default function BoostPage() {
  const [loading, setLoading] = useState<string | null>(null);

  const handlePurchase = async (plan: BoostPlan) => {
    try {
      setLoading(plan.id);
      
      const { data: { user }, error } = await supabase.auth.getUser();

      if (error || !user) {
        throw new Error("User not logged in or unable to fetch user");
      }

      const response = await fetch(`${process.env.NEXT_PUBLIC_BACKEND_URL}/api/stripe/create-checkout-session`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          priceId: plan.stripePriceId,
          planName: plan.name,
          charms: plan.charms,
          userId: user.id,
        }),
      });
  
      if (!response.ok) {
        throw new Error('Failed to create checkout session');
      }
  
      const { url } = await response.json();
      
      // Redirect to Stripe checkout
      window.location.href = url;
      
    } catch (error) {
      console.error("Error initiating payment:", error);
      alert("Failed to initiate payment. Please try again.");
      setLoading(null);
    }
  };

  const getPlanCardClassName = (plan: BoostPlan) => {
    if (plan.premium) {
      return "bg-gradient-to-br from-blue-900/20 to-indigo-900/20 border-blue-500/20 backdrop-blur-sm hover:border-blue-400/30 transition-all duration-300 group relative overflow-hidden ring-1 ring-blue-500/15 shadow-lg shadow-blue-500/10";
    }
    if (plan.popular) {
      return "bg-gradient-to-br from-blue-900/15 to-cyan-900/15 border-blue-500/20 backdrop-blur-sm hover:border-blue-400/30 transition-all duration-300 group relative overflow-hidden ring-1 ring-blue-500/15 shadow-lg shadow-blue-500/8";
    }
    return "bg-gray-900/50 border-gray-800/50 backdrop-blur-sm hover:border-gray-700/50 transition-all duration-300 group relative overflow-hidden";
  };

  const getButtonClassName = (plan: BoostPlan) => {
    if (plan.premium) {
      return "bg-gradient-to-r from-blue-500 to-indigo-500 hover:from-blue-600 hover:to-indigo-600 text-white";
    }
    if (plan.popular) {
      return "bg-gradient-to-r from-blue-500 to-cyan-500 hover:from-blue-600 hover:to-cyan-600 text-white";
    }
    return "bg-gray-700 hover:bg-gray-600 text-white";
  };

  return (
    <div className="min-h-screen bg-black px-6 py-16 md:px-10 lg:py-14">
      <div className="max-w-8xl mx-auto">
        {/* Header */}
        <div className="mb-12 text-center">
          <div className="flex items-center justify-center space-x-4 mb-6">
            <div className="w-12 h-12 bg-gradient-to-br from-yellow-600 to-orange-600 rounded-2xl flex items-center justify-center">
              <Sparkles className="w-6 h-6 text-white" />
            </div>
            <h1 className="text-4xl md:text-5xl font-bold text-white">Boost Your Chats</h1>
          </div>
          <p className="text-gray-400 max-w-3xl mx-auto text-base md:text-lg">
            Get more charms to continue your conversations with our AI chat agent. 
            Choose the perfect plan for your needs and never run out of chat time.
          </p>
        </div>
  
        {/* Pricing Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-10">
          {boostPlans.map((plan) => (
            <Card
              key={plan.id}
              className={cn(
                "p-6 md:p-8 min-h-[640px]",
                getPlanCardClassName(plan)
              )}
            >
              {/* Popular/Premium Badge */}
              {(plan.popular || plan.premium) && (
                <div className="absolute top-4 right-4">
                  <Badge
                    className={cn(
                      "text-xs font-semibold",
                      plan.premium
                        ? "bg-gradient-to-r from-blue-400 to-indigo-400 text-white"
                        : "bg-gradient-to-r from-blue-400 to-cyan-400 text-white"
                    )}
                  >
                    {plan.premium ? "PREMIUM" : "POPULAR"}
                  </Badge>
                </div>
              )}
  
              <CardHeader className="pb-6 text-center">
                <div className="flex justify-center mb-4">
                  <div className={cn(
                    "w-16 h-16 rounded-2xl flex items-center justify-center",
                    plan.premium
                      ? "bg-gradient-to-br from-blue-400 to-indigo-400"
                      : plan.popular
                      ? "bg-gradient-to-br from-blue-400 to-cyan-400"
                      : "bg-gradient-to-br from-gray-500 to-gray-600"
                  )}>
                    {plan.icon}
                  </div>
                </div>
                
                <CardTitle className="text-white text-2xl mb-3">
                  {plan.name}
                </CardTitle>
                
                <div className="space-y-1">
                  <div className="flex items-center justify-center space-x-2">
                    <span className="text-4xl font-bold text-white">
                      ${plan.price}
                    </span>
                    {plan.savings && (
                      <Badge variant="outline" className="text-green-400 border-green-500/50 bg-green-500/10 text-xs">
                        {plan.savings}
                      </Badge>
                    )}
                  </div>
                  
                  <div className="flex items-center justify-center space-x-2">
                    <Sparkles className="w-5 h-5 text-yellow-400" />
                    <span className="text-2xl font-semibold text-yellow-400">
                      {plan.charms.toLocaleString()}
                    </span>
                    <span className="text-gray-400 text-sm">charms</span>
                  </div>
                </div>
              </CardHeader>
  
              <CardContent className="space-y-6 flex flex-col h-full">
                <p className="text-gray-400 text-sm text-center leading-relaxed">
                  {plan.description}
                </p>
  
                {/* Features List */}
                <div className="space-y-3 flex-grow">
                  {plan.features.map((feature, index) => (
                    <div key={index} className="flex items-center space-x-2">
                      <Check className="w-4 h-4 text-green-400 flex-shrink-0" />
                      <span className="text-gray-300 text-sm">{feature}</span>
                    </div>
                  ))}
                </div>
  
                {/* Purchase Button - Fixed at bottom */}
                <div className="mt-auto pt-4">
                  <Button
                    onClick={() => handlePurchase(plan)}
                    disabled={loading === plan.id}
                    className={cn(
                      "w-full py-3 text-sm font-semibold text-white",
                      getButtonClassName(plan)
                    )}
                  >
                    {loading === plan.id ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        Processing...
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-4 h-4 mr-2" />
                        Get {plan.charms.toLocaleString()} Charms
                      </>
                    )}
                  </Button>
                </div>
              </CardContent>
  
              {/* Hover Effect */}
              <div className={cn(
                "absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none",
                plan.premium
                  ? "bg-gradient-to-r from-blue-400/5 to-indigo-400/5"
                  : plan.popular
                  ? "bg-gradient-to-r from-blue-400/5 to-cyan-400/5"
                  : "bg-gradient-to-r from-gray-500/5 to-gray-600/5"
              )} />
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}
  