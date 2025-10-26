// components/OffersManager.tsx
import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Plus, Minus, Tag, Crown, Star, Zap, Gift, Truck, Award, Sparkles } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

interface OfferTier {
  id: string;
  quantity: number;
  discount_percentage: number;
  original_price: number;
  discounted_price: number;
  badge?: 'most_popular' | 'best_deal' | 'limited' | 'featured';
  free_shipping: boolean;
  free_ebook: boolean;
  free_gift: boolean;
}

interface OffersProps {
  basePrice?: number;
  onOffersChange?: (offers: OfferTier[]) => void;
}

export default function OffersManager({ basePrice = 32.95, onOffersChange }: OffersProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [enableOffers, setEnableOffers] = useState(true);
  // Start with empty offers array
  const [offers, setOffers] = useState<OfferTier[]>([]);

  const calculateDiscountedPrice = (original: number, discount: number) => {
    return original * (1 - discount / 100);
  };

  const updateOffer = (id: string, field: keyof OfferTier, value: any) => {
    const updatedOffers = offers.map(offer => {
      if (offer.id === id) {
        const updated = { ...offer, [field]: value };
        
        // Recalculate discounted price if quantity or discount changes
        if (field === 'quantity' || field === 'discount_percentage') {
          const originalPrice = field === 'quantity' ? value * basePrice : offer.quantity * basePrice;
          const discount = field === 'discount_percentage' ? value : offer.discount_percentage;
          updated.discounted_price = calculateDiscountedPrice(originalPrice, discount);
          updated.original_price = originalPrice;
        }
        
        return updated;
      }
      return offer;
    });
    
    setOffers(updatedOffers);
    onOffersChange?.(updatedOffers);
  };

  const addOffer = () => {
    const newOffer: OfferTier = {
      id: Date.now().toString(),
      quantity: 1,
      discount_percentage: 10,
      original_price: basePrice,
      discounted_price: calculateDiscountedPrice(basePrice, 10),
      badge: undefined,
      free_shipping: false,
      free_ebook: false,
      free_gift: false
    };
    const updatedOffers = [...offers, newOffer];
    setOffers(updatedOffers);
    onOffersChange?.(updatedOffers);
  };

  const removeOffer = (id: string) => {
    const updatedOffers = offers.filter(offer => offer.id !== id);
    setOffers(updatedOffers);
    onOffersChange?.(updatedOffers);
  };

  const getBadgeConfig = (badge?: string) => {
    switch (badge) {
      case 'most_popular':
        return { 
          label: 'Most Popular', 
          color: 'bg-purple-100 dark:bg-purple-900/30 text-purple-800 dark:text-purple-300 border-purple-200 dark:border-purple-800', 
          icon: Star 
        };
      case 'best_deal':
        return { 
          label: 'Best Deal', 
          color: 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300 border-green-200 dark:border-green-800', 
          icon: Crown 
        };
      case 'limited':
        return { 
          label: 'Limited', 
          color: 'bg-orange-100 dark:bg-orange-900/30 text-orange-800 dark:text-orange-300 border-orange-200 dark:border-orange-800', 
          icon: Zap 
        };
      case 'featured':
        return { 
          label: 'Featured', 
          color: 'bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-300 border-blue-200 dark:border-blue-800', 
          icon: Sparkles 
        };
      default:
        return null;
    }
  };

  return (
    <Card className="border-l-4 border-l-purple-500 dark:border-l-purple-400 bg-gradient-to-r from-purple-50 to-white dark:from-purple-950/20 dark:to-gray-900/50">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-purple-100 dark:bg-purple-900/30 rounded-lg">
              <Tag className="w-5 h-5 text-purple-600 dark:text-purple-400" />
            </div>
            <div>
              <CardTitle className="text-lg bg-gradient-to-r from-purple-600 to-purple-800 dark:from-purple-400 dark:to-purple-300 bg-clip-text text-transparent">
                Special Offers & Bundles
              </CardTitle>
              <CardDescription className="dark:text-gray-400">
                Create quantity-based discount tiers and bundles
              </CardDescription>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Switch
              checked={enableOffers}
              onCheckedChange={setEnableOffers}
            />
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setIsExpanded(!isExpanded)}
              className="h-8 w-8 p-0 hover:bg-purple-100 dark:hover:bg-purple-900/30"
            >
              {isExpanded ? (
                <Minus className="w-4 h-4" />
              ) : (
                <Plus className="w-4 h-4" />
              )}
            </Button>
          </div>
        </div>
      </CardHeader>

      {isExpanded && enableOffers && (
        <CardContent className="space-y-6 pt-0">
        

          {/* Offers Grid - Show when there are offers */}
          {offers.length > 0 && (
            <div className="grid gap-4">
              {offers.map((offer) => {
                const badgeConfig = getBadgeConfig(offer.badge);
                const BadgeIcon = badgeConfig?.icon;
                const savings = offer.original_price - offer.discounted_price;
                
                return (
                  <div
                    key={offer.id}
                    className={`p-5 rounded-xl border-2 transition-all duration-300 hover:shadow-md ${
                      badgeConfig 
                        ? 'border-purple-300 dark:border-purple-700 bg-white dark:bg-gray-800/50' 
                        : 'border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800/50 hover:border-purple-200 dark:hover:border-purple-600'
                    } ${badgeConfig?.color.includes('green') ? 'border-green-300 dark:border-green-700' : ''}`}
                  >
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-purple-600 rounded-xl flex items-center justify-center shadow-md">
                          <span className="font-bold text-white text-lg">
                            {offer.quantity}
                          </span>
                        </div>
                        <div>
                          <h4 className="font-bold text-xl dark:text-white">
                            {offer.quantity} Item{offer.quantity > 1 ? 's' : ''}
                          </h4>
                          <div className="flex items-center gap-2 mt-1 flex-wrap">
                            <Badge className="bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 border-0 font-semibold">
                              SAVE {offer.discount_percentage}%
                            </Badge>
                            {(offer.free_ebook || offer.free_shipping || offer.free_gift) && (
                              <div className="flex items-center gap-1">
                                <Sparkles className="w-3 h-3 text-yellow-500" />
                                <span className="text-xs text-muted-foreground dark:text-gray-400">
                                  FREE {offer.free_ebook && 'eBook'}{offer.free_ebook && (offer.free_shipping || offer.free_gift) && ' + '}
                                  {offer.free_shipping && 'Shipping'}{offer.free_shipping && offer.free_gift && ' + '}
                                  {offer.free_gift && 'Gift'}
                                </span>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                      
                      {badgeConfig && (
                        <Badge className={`${badgeConfig.color} border font-semibold`}>
                          {BadgeIcon && <BadgeIcon className="w-3 h-3 mr-1" />}
                          {badgeConfig.label}
                        </Badge>
                      )}
                    </div>

                    {/* Price Section */}
                    <div className="flex items-center justify-between mb-4">
                      <div className="space-y-1">
                        <div className="flex items-center gap-3">
                          <span className="text-3xl font-bold text-gray-900 dark:text-white">
                            ${offer.discounted_price.toFixed(2)}
                          </span>
                          <span className="text-lg text-gray-500 dark:text-gray-400 line-through">
                            ${offer.original_price.toFixed(2)}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <p className="text-sm font-semibold text-green-600 dark:text-green-400">
                            Save ${savings.toFixed(2)}
                          </p>
                          <span className="text-xs text-muted-foreground dark:text-gray-400">
                            • ${(offer.discounted_price / offer.quantity).toFixed(2)}/each
                          </span>
                        </div>
                      </div>
                      
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => removeOffer(offer.id)}
                        className="h-9 w-9 p-0 text-destructive border-destructive/20 hover:bg-destructive/10"
                      >
                        <Minus className="w-4 h-4" />
                      </Button>
                    </div>

                    {/* Quick Edit */}
                    <div className="p-3 bg-gray-50 dark:bg-gray-800/30 rounded-lg space-y-3">
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                        <div className="space-y-2">
                          <Label className="text-xs font-medium">Quantity</Label>
                          <Input
                            type="number"
                            min="1"
                            value={offer.quantity}
                            onChange={(e) => updateOffer(offer.id, 'quantity', parseInt(e.target.value) || 1)}
                            className="h-9 text-sm"
                          />
                        </div>
                        <div className="space-y-2">
                          <Label className="text-xs font-medium">Discount %</Label>
                          <Input
                            type="number"
                            min="0"
                            max="100"
                            value={offer.discount_percentage}
                            onChange={(e) => updateOffer(offer.id, 'discount_percentage', parseInt(e.target.value) || 0)}
                            className="h-9 text-sm"
                          />
                        </div>
                        <div className="space-y-2">
                          <Label className="text-xs font-medium">Badge</Label>
                          <Select
                            value={offer.badge || "none"}
                            onValueChange={(value) => updateOffer(offer.id, 'badge', value === "none" ? undefined : value)}
                          >
                            <SelectTrigger className="h-9 text-sm">
                              <SelectValue placeholder="No badge" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="none">No Badge</SelectItem>
                              <SelectItem value="most_popular">Most Popular</SelectItem>
                              <SelectItem value="best_deal">Best Deal</SelectItem>
                              <SelectItem value="featured">Featured</SelectItem>
                              <SelectItem value="limited">Limited</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        <div className="space-y-2">
                          <Label className="text-xs font-medium">Free Benefits</Label>
                          <div className="flex gap-1">
                            <Button
                              variant={offer.free_shipping ? "default" : "outline"}
                              size="sm"
                              onClick={() => updateOffer(offer.id, 'free_shipping', !offer.free_shipping)}
                              className="h-9 w-9 p-0"
                            >
                              <Truck className="w-3 h-3" />
                            </Button>
                            <Button
                              variant={offer.free_ebook ? "default" : "outline"}
                              size="sm"
                              onClick={() => updateOffer(offer.id, 'free_ebook', !offer.free_ebook)}
                              className="h-9 w-9 p-0"
                            >
                              <Award className="w-3 h-3" />
                            </Button>
                            <Button
                              variant={offer.free_gift ? "default" : "outline"}
                              size="sm"
                              onClick={() => updateOffer(offer.id, 'free_gift', !offer.free_gift)}
                              className="h-9 w-9 p-0"
                            >
                              <Gift className="w-3 h-3" />
                            </Button>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
            {/* Add Offer Button - Always show at top */}
          <Button
            onClick={addOffer}
            variant="outline"
            className="w-full border-dashed border-2 h-12 text-lg hover:border-purple-300 dark:hover:border-purple-600 hover:bg-purple-50 dark:hover:bg-purple-950/20"
          >
            <Plus className="w-5 h-5 mr-2" />
            Add New Offer Tier
          </Button>
        </CardContent>
      )}

      {isExpanded && !enableOffers && (
        <CardContent className="pt-0">
          <div className="text-center py-12 text-muted-foreground dark:text-gray-400">
            <Tag className="w-16 h-16 mx-auto mb-4 opacity-50" />
            <p className="text-lg font-medium mb-2">Offers Disabled</p>
            <p className="text-sm max-w-sm mx-auto">
              Enable special offers to create attractive quantity-based discounts and bundles for your customers
            </p>
          </div>
        </CardContent>
      )}
    </Card>
  );
}