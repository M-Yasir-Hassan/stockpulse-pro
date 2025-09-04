"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { DiamondPlus, CreditCard, ShieldPlus, BadgePlus, CirclePower } from "lucide-react";
import { toast } from "sonner";

export default function ProPromoCard() {
  const [isOpen, setIsOpen] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [isUpgrading, setIsUpgrading] = useState(false);
  const [isYearly, setIsYearly] = useState(false);

  const handleDismiss = () => {
    setIsOpen(false);
    if (typeof window !== "undefined") {
      sessionStorage.setItem("promo-dismissed", "true");
    }
  };

  const handleUpgrade = async () => {
    setIsUpgrading(true);
    
    // Mock checkout flow
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    setIsUpgrading(false);
    toast.success("Welcome to Pro! Your account has been upgraded.", {
      description: "You now have access to all premium features.",
    });
  };

  const monthlyPrice = 19;
  const yearlyPrice = 15;

  if (!isOpen) return null;

  return (
    <>
      <Card className="bg-card border-sidebar-border relative overflow-hidden">
        {/* Gradient accent band */}
        <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-primary via-accent to-primary" />
        
        <CardHeader className="pb-3">
          <div className="flex items-center gap-2 mb-2">
            <DiamondPlus className="w-5 h-5 text-primary" />
            <h3 className="font-heading font-semibold text-foreground">Upgrade to Pro</h3>
          </div>
          <p className="text-sm text-muted-foreground">
            Unlock advanced features and take your trading to the next level
          </p>
        </CardHeader>

        <CardContent className="space-y-4">
          {/* Benefits */}
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-sm">
              <CirclePower className="w-4 h-4 text-primary flex-shrink-0" />
              <span className="text-foreground">Advanced alerts & notifications</span>
            </div>
            <div className="flex items-center gap-2 text-sm">
              <BadgePlus className="w-4 h-4 text-primary flex-shrink-0" />
              <span className="text-foreground">Unlimited watchlists</span>
            </div>
            <div className="flex items-center gap-2 text-sm">
              <ShieldPlus className="w-4 h-4 text-primary flex-shrink-0" />
              <span className="text-foreground">Priority support</span>
            </div>
          </div>

          {/* Pricing toggle */}
          <div className="bg-muted rounded-lg p-3">
            <div className="flex items-center justify-center gap-2 mb-2">
              <button
                onClick={() => setIsYearly(false)}
                className={`px-3 py-1 rounded text-sm font-medium transition-colors ${
                  !isYearly 
                    ? "bg-primary text-primary-foreground" 
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                Monthly
              </button>
              <button
                onClick={() => setIsYearly(true)}
                className={`px-3 py-1 rounded text-sm font-medium transition-colors relative ${
                  isYearly 
                    ? "bg-primary text-primary-foreground" 
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                Yearly
                {isYearly && <Badge className="absolute -top-2 -right-2 text-xs bg-accent text-accent-foreground">20% off</Badge>}
              </button>
            </div>
            <div className="text-center">
              <span className="text-2xl font-bold text-foreground">
                ${isYearly ? yearlyPrice : monthlyPrice}
              </span>
              <span className="text-muted-foreground text-sm">
                /{isYearly ? "month" : "month"}
              </span>
              {isYearly && (
                <div className="text-xs text-muted-foreground">
                  Billed annually (${yearlyPrice * 12})
                </div>
              )}
            </div>
          </div>

          {/* CTAs */}
          <div className="space-y-2">
            <Button 
              onClick={handleUpgrade}
              disabled={isUpgrading}
              className="w-full bg-primary hover:bg-primary/90 text-primary-foreground"
              size="sm"
            >
              <CreditCard className="w-4 h-4 mr-2" />
              {isUpgrading ? "Processing..." : "Upgrade Now"}
            </Button>
            
            <div className="flex items-center justify-between text-xs">
              <button
                onClick={() => setShowModal(true)}
                className="text-primary hover:text-primary/80 transition-colors"
              >
                Learn more
              </button>
              <button
                onClick={handleDismiss}
                className="text-muted-foreground hover:text-foreground transition-colors"
              >
                Maybe later
              </button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Learn More Modal */}
      <Dialog open={showModal} onOpenChange={setShowModal}>
        <DialogContent className="max-w-2xl bg-popover border-border">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <DiamondPlus className="w-5 h-5 text-primary" />
              Pro Features Overview
            </DialogTitle>
            <DialogDescription>
              Everything you need to take your trading to the next level
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-6 py-4">
            {/* Feature comparison table */}
            <div className="overflow-hidden rounded-lg border border-border">
              <table className="w-full">
                <thead className="bg-muted">
                  <tr>
                    <th className="text-left p-3 font-medium text-foreground">Feature</th>
                    <th className="text-center p-3 font-medium text-muted-foreground">Free</th>
                    <th className="text-center p-3 font-medium text-primary">Pro</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  <tr>
                    <td className="p-3 text-foreground">Watchlists</td>
                    <td className="p-3 text-center text-muted-foreground">3</td>
                    <td className="p-3 text-center text-primary font-semibold">Unlimited</td>
                  </tr>
                  <tr>
                    <td className="p-3 text-foreground">Price Alerts</td>
                    <td className="p-3 text-center text-muted-foreground">Basic</td>
                    <td className="p-3 text-center text-primary font-semibold">Advanced</td>
                  </tr>
                  <tr>
                    <td className="p-3 text-foreground">Support</td>
                    <td className="p-3 text-center text-muted-foreground">Community</td>
                    <td className="p-3 text-center text-primary font-semibold">Priority</td>
                  </tr>
                  <tr>
                    <td className="p-3 text-foreground">API Access</td>
                    <td className="p-3 text-center text-muted-foreground">-</td>
                    <td className="p-3 text-center text-primary font-semibold">✓</td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* Mock screenshot placeholders */}
            <div className="grid md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <h4 className="font-medium text-foreground">Advanced Alerts</h4>
                <div className="bg-muted rounded-lg p-4 h-24 flex items-center justify-center">
                  <CirclePower className="w-8 h-8 text-primary" />
                </div>
                <p className="text-sm text-muted-foreground">
                  Set complex conditional alerts with multiple triggers
                </p>
              </div>
              <div className="space-y-2">
                <h4 className="font-medium text-foreground">Unlimited Watchlists</h4>
                <div className="bg-muted rounded-lg p-4 h-24 flex items-center justify-center">
                  <BadgePlus className="w-8 h-8 text-primary" />
                </div>
                <p className="text-sm text-muted-foreground">
                  Organize your investments with unlimited custom lists
                </p>
              </div>
            </div>

            <div className="flex gap-3 pt-4">
              <Button 
                onClick={handleUpgrade}
                disabled={isUpgrading}
                className="flex-1 bg-primary hover:bg-primary/90 text-primary-foreground"
              >
                <CreditCard className="w-4 h-4 mr-2" />
                {isUpgrading ? "Processing..." : "Start Pro Trial"}
              </Button>
              <Button 
                variant="outline" 
                onClick={() => setShowModal(false)}
                className="flex-1"
              >
                Maybe Later
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}