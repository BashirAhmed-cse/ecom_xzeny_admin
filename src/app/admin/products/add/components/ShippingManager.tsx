// components/ShippingManager.tsx
import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Plus, Minus, Truck, Clock, DollarSign, MapPin, Zap, Rocket, FileText, Globe } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import dynamic from "next/dynamic";

// Dynamically import Tiptap editor
const TiptapEditor = dynamic(() => import('@/components/TiptapEditor'), {
  ssr: false,
  loading: () => (
    <div className="border rounded-lg min-h-[200px] p-4 bg-muted/50 flex items-center justify-center">
      <div className="text-center text-muted-foreground">
        <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary mx-auto mb-2"></div>
        Loading editor...
      </div>
    </div>
  ),
});

interface ShippingRate {
  id: string;
  name: string;
  price: number;
  free_shipping_threshold?: number;
  delivery_days_min: number;
  delivery_days_max: number;
  countries: string[];
  is_active: boolean;
  icon?: 'standard' | 'express' | 'international' | 'free';
  translations?: Record<string, {
    name: string;
    description?: string;
  }>;
}

interface Language {
  code: string;
  name: string;
}

interface ShippingProps {
  onShippingChange?: (shipping: any) => void;
  languages?: Language[];
  enableTranslations?: boolean;
}

export default function ShippingManager({ 
  onShippingChange, 
  languages = [],
  enableTranslations = false 
}: ShippingProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [enableFreeShipping, setEnableFreeShipping] = useState(true);
  const [freeShippingThreshold, setFreeShippingThreshold] = useState(50);
  const [showShippingDetails, setShowShippingDetails] = useState(false);
  const [shippingDetails, setShippingDetails] = useState("");
  const [shippingDetailsTranslations, setShippingDetailsTranslations] = useState<Record<string, string>>({});
  const [activeLanguage, setActiveLanguage] = useState("en");
  
  // Start with empty shipping rates array
  const [shippingRates, setShippingRates] = useState<ShippingRate[]>([]);

  const getRateIcon = (iconType?: string) => {
    switch (iconType) {
      case 'express':
        return <Rocket className="w-4 h-4 text-orange-500" />;
      case 'international':
        return <MapPin className="w-4 h-4 text-blue-500" />;
      case 'free':
        return <Zap className="w-4 h-4 text-green-500" />;
      default:
        return <Truck className="w-4 h-4 text-gray-500" />;
    }
  };

  const getRateColor = (iconType?: string) => {
    switch (iconType) {
      case 'express':
        return 'bg-orange-100 dark:bg-orange-950/20 text-orange-700 dark:text-orange-300';
      case 'international':
        return 'bg-blue-100 dark:bg-blue-950/20 text-blue-700 dark:text-blue-300';
      case 'free':
        return 'bg-green-100 dark:bg-green-950/20 text-green-700 dark:text-green-300';
      default:
        return 'bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300';
    }
  };

  // Get display name for shipping rate (with translation fallback)
  const getRateDisplayName = (rate: ShippingRate, langCode: string = "en") => {
    if (rate.translations?.[langCode]?.name) {
      return rate.translations[langCode].name;
    }
    return rate.name;
  };

  const updateShippingRate = (id: string, field: keyof ShippingRate, value: any) => {
    const updatedRates = shippingRates.map(rate => 
      rate.id === id ? { ...rate, [field]: value } : rate
    );
    setShippingRates(updatedRates);
    triggerChange();
  };

  const updateShippingRateTranslation = (id: string, langCode: string, field: string, value: string) => {
    const updatedRates = shippingRates.map(rate => {
      if (rate.id === id) {
        const translations = rate.translations || {};
        return {
          ...rate,
          translations: {
            ...translations,
            [langCode]: {
              ...translations[langCode],
              [field]: value
            }
          }
        };
      }
      return rate;
    });
    setShippingRates(updatedRates);
    triggerChange();
  };

  const addShippingRate = () => {
    const newRate: ShippingRate = {
      id: Date.now().toString(),
      name: 'Standard Shipping',
      price: 0,
      delivery_days_min: 3,
      delivery_days_max: 7,
      countries: ['US'],
      is_active: true,
      icon: 'standard',
      translations: {}
    };
    const updatedRates = [...shippingRates, newRate];
    setShippingRates(updatedRates);
    triggerChange();
  };

  const removeShippingRate = (id: string) => {
    const updatedRates = shippingRates.filter(rate => rate.id !== id);
    setShippingRates(updatedRates);
    triggerChange();
  };

  const handleShippingDetailsTranslation = (langCode: string, value: string) => {
    setShippingDetailsTranslations(prev => ({
      ...prev,
      [langCode]: value
    }));
    triggerChange();
  };

  const triggerChange = () => {
    onShippingChange?.({
      shipping_rates: shippingRates,
      free_shipping: enableFreeShipping ? {
        enabled: true,
        threshold: freeShippingThreshold
      } : { enabled: false },
      shipping_details: shippingDetails,
      shipping_details_translations: shippingDetailsTranslations
    });
  };

  const activeRates = shippingRates.filter(rate => rate.is_active);

  return (
    <Card className="border-l-4 border-l-blue-500 dark:border-l-blue-400 bg-gradient-to-r from-blue-50 to-white dark:from-blue-950/20 dark:to-gray-900/50">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-100 dark:bg-blue-900/30 rounded-lg">
              <Truck className="w-5 h-5 text-blue-600 dark:text-blue-400" />
            </div>
            <div>
              <CardTitle className="text-lg bg-gradient-to-r from-blue-600 to-blue-800 dark:from-blue-400 dark:to-blue-300 bg-clip-text text-transparent flex items-center gap-2">
                Shipping & Delivery
                {enableTranslations && languages.length > 0 && (
                  <Badge variant="outline" className="text-xs">
                    <Globe className="w-3 h-3 mr-1" />
                    Multi-language
                  </Badge>
                )}
              </CardTitle>
              <CardDescription className="dark:text-gray-400">
                Configure shipping rates, delivery options, and details
              </CardDescription>
            </div>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setIsExpanded(!isExpanded)}
            className="h-8 w-8 p-0 hover:bg-blue-100 dark:hover:bg-blue-900/30"
          >
            {isExpanded ? (
              <Minus className="w-4 h-4" />
            ) : (
              <Plus className="w-4 h-4" />
            )}
          </Button>
        </div>
      </CardHeader>

      {isExpanded && (
        <CardContent className="space-y-6 pt-0">
          {/* Free Shipping Configuration */}
          <div className="p-4 rounded-lg border bg-white dark:bg-gray-800/50 shadow-sm">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-green-100 dark:bg-green-900/30 rounded-lg">
                  <Zap className="w-4 h-4 text-green-600 dark:text-green-400" />
                </div>
                <div>
                  <Label className="text-sm font-medium dark:text-gray-200">Free Shipping</Label>
                  <p className="text-xs text-muted-foreground dark:text-gray-400">
                    Offer free shipping on orders above certain amount
                  </p>
                </div>
              </div>
              <Switch
                checked={enableFreeShipping}
                onCheckedChange={(checked) => {
                  setEnableFreeShipping(checked);
                  triggerChange();
                }}
              />
            </div>

            {enableFreeShipping && (
              <div className="pl-12 space-y-3 mt-3">
                <div className="flex items-center gap-3">
                  <div className="relative flex-1">
                    <DollarSign className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <Input
                      type="number"
                      step="0.01"
                      value={freeShippingThreshold}
                      onChange={(e) => {
                        setFreeShippingThreshold(parseFloat(e.target.value) || 0);
                        triggerChange();
                      }}
                      placeholder="50.00"
                      className="pl-9"
                    />
                  </div>
                  <Badge variant="secondary" className="whitespace-nowrap">
                    Minimum order
                  </Badge>
                </div>
              </div>
            )}
          </div>

          {/* Shipping Details Section */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-purple-100 dark:bg-purple-900/30 rounded-lg">
                  <FileText className="w-4 h-4 text-purple-600 dark:text-purple-400" />
                </div>
                <div>
                  <Label className="text-sm font-medium dark:text-gray-200">Shipping Details</Label>
                  <p className="text-xs text-muted-foreground dark:text-gray-400">
                    Add detailed shipping information and policies
                  </p>
                </div>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowShippingDetails(!showShippingDetails)}
                className="h-8 w-8 p-0 hover:bg-purple-100 dark:hover:bg-purple-900/30"
              >
                {showShippingDetails ? (
                  <Minus className="w-4 h-4" />
                ) : (
                  <Plus className="w-4 h-4" />
                )}
              </Button>
            </div>

            {showShippingDetails && (
              <div className="space-y-4">
                {enableTranslations && languages.length > 0 ? (
                  <Tabs value={activeLanguage} onValueChange={setActiveLanguage}>
                    <TabsList className="grid w-full grid-cols-2 md:grid-cols-5">
                      {languages.map(lang => (
                        <TabsTrigger key={lang.code} value={lang.code} className="text-xs">
                          {lang.name}
                        </TabsTrigger>
                      ))}
                    </TabsList>
                    
                    {languages.map(lang => (
                      <TabsContent key={lang.code} value={lang.code} className="space-y-2">
                        <Label htmlFor={`shipping-details-${lang.code}`} className="text-sm font-medium">
                          Shipping Details ({lang.name})
                          {lang.code === 'en' && <span className="text-red-500 ml-1">*</span>}
                        </Label>
                        {lang.code === 'en' ? (
                          <TiptapEditor 
                            value={shippingDetails} 
                            onChange={(val) => {
                              setShippingDetails(val);
                              triggerChange();
                            }} 
                          />
                        ) : (
                          <TiptapEditor 
                            value={shippingDetailsTranslations[lang.code] || ''} 
                            onChange={(val) => handleShippingDetailsTranslation(lang.code, val)} 
                          />
                        )}
                        <p className="text-xs text-muted-foreground">
                          Add detailed information about shipping methods, delivery times, return policies, etc.
                          {lang.code !== 'en' && !shippingDetailsTranslations[lang.code] && (
                            <span className="text-orange-600 ml-1">
                              ⚠️ No translation provided. English version will be used.
                            </span>
                          )}
                        </p>
                      </TabsContent>
                    ))}
                  </Tabs>
                ) : (
                  <div className="space-y-2">
                    <Label htmlFor="shipping-details" className="text-sm font-medium">
                      Shipping Details & Policies
                    </Label>
                    <TiptapEditor 
                      value={shippingDetails} 
                      onChange={(val) => {
                        setShippingDetails(val);
                        triggerChange();
                      }} 
                    />
                    <p className="text-xs text-muted-foreground">
                      Add detailed information about shipping methods, delivery times, return policies, etc.
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Shipping Rates Header */}
          <div className="flex items-center justify-between">
            <div>
              <Label className="text-sm font-medium dark:text-gray-200">Shipping Rates</Label>
              <p className="text-xs text-muted-foreground dark:text-gray-400">
                {activeRates.length} active shipping method{activeRates.length !== 1 ? 's' : ''}
                {enableTranslations && (
                  <span className="ml-2">
                    • {shippingRates.filter(rate => rate.translations && Object.keys(rate.translations).length > 0).length} with translations
                  </span>
                )}
              </p>
            </div>
            <Button
              onClick={addShippingRate}
              variant="outline"
              size="sm"
              className="flex items-center gap-2 border-blue-200 dark:border-blue-800 hover:bg-blue-50 dark:hover:bg-blue-950/30"
            >
              <Plus className="w-4 h-4" />
              Add Rate
            </Button>
          </div>

          {/* Shipping Rates Grid */}
          {shippingRates.length > 0 && (
            <div className="grid gap-4">
              {shippingRates.map((rate) => (
                <div
                  key={rate.id}
                  className={`p-4 rounded-lg border transition-all ${
                    rate.is_active 
                      ? 'border-blue-200 dark:border-blue-800 bg-white dark:bg-gray-800/50 shadow-sm' 
                      : 'border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/30 opacity-60'
                  }`}
                >
                  {/* Rate Header */}
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-3">
                      <Switch
                        checked={rate.is_active}
                        onCheckedChange={(checked) => updateShippingRate(rate.id, 'is_active', checked)}
                      />
                      <div className="flex items-center gap-2">
                        <div className={`p-2 rounded-lg ${getRateColor(rate.icon)}`}>
                          {getRateIcon(rate.icon)}
                        </div>
                        <Input
                          value={getRateDisplayName(rate)}
                          onChange={(e) => updateShippingRate(rate.id, 'name', e.target.value)}
                          className="font-medium border-none bg-transparent p-0 text-lg focus:ring-0"
                          placeholder="Shipping rate name"
                        />
                        {enableTranslations && rate.translations && Object.keys(rate.translations).length > 0 && (
                          <Badge variant="outline" className="text-xs flex items-center gap-1">
                            <Globe className="w-3 h-3" />
                            {Object.keys(rate.translations).length}
                          </Badge>
                        )}
                      </div>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => removeShippingRate(rate.id)}
                      className="h-8 w-8 p-0 text-destructive hover:bg-destructive/10"
                    >
                      <Minus className="w-4 h-4" />
                    </Button>
                  </div>

                  {/* Rate Translations */}
                  {enableTranslations && languages.length > 0 && (
                    <div className="mb-4 p-3 border rounded-lg bg-muted/10 space-y-3">
                      <Label className="text-sm font-medium flex items-center gap-2">
                        <Globe className="w-4 h-4" />
                        Rate Name Translations
                      </Label>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {languages.filter(lang => lang.code !== 'en').map(lang => (
                          <div key={lang.code} className="space-y-2">
                            <Label htmlFor={`${rate.id}-name-${lang.code}`} className="text-xs">
                              {lang.name}
                              <span className="text-muted-foreground ml-1">(Optional)</span>
                            </Label>
                            <Input
                              id={`${rate.id}-name-${lang.code}`}
                              placeholder={`${lang.name} name for ${getRateDisplayName(rate)}`}
                              value={rate.translations?.[lang.code]?.name || ''}
                              onChange={(e) => updateShippingRateTranslation(rate.id, lang.code, 'name', e.target.value)}
                              className="text-sm"
                            />
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Rate Details */}
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-3 mb-3">
                    <div className="space-y-2">
                      <Label className="text-xs">Price ($)</Label>
                      <div className="relative">
                        <DollarSign className="absolute left-3 top-1/2 transform -translate-y-1/2 w-3 h-3 text-muted-foreground" />
                        <Input
                          type="number"
                          step="0.01"
                          value={rate.price}
                          onChange={(e) => updateShippingRate(rate.id, 'price', parseFloat(e.target.value) || 0)}
                          placeholder="0.00"
                          className="pl-8"
                        />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label className="text-xs">Min Days</Label>
                      <Input
                        type="number"
                        value={rate.delivery_days_min}
                        onChange={(e) => updateShippingRate(rate.id, 'delivery_days_min', parseInt(e.target.value) || 0)}
                        placeholder="3"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label className="text-xs">Max Days</Label>
                      <Input
                        type="number"
                        value={rate.delivery_days_max}
                        onChange={(e) => updateShippingRate(rate.id, 'delivery_days_max', parseInt(e.target.value) || 0)}
                        placeholder="7"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label className="text-xs">Countries</Label>
                      <Select
                        value={rate.countries[0] === '*' ? 'all' : 'specific'}
                        onValueChange={(value) => updateShippingRate(rate.id, 'countries', value === 'all' ? ['*'] : ['US'])}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">All Countries</SelectItem>
                          <SelectItem value="specific">Specific Countries</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  {/* Country Selection */}
                  {rate.countries[0] !== '*' && (
                    <div className="space-y-2 mb-3">
                      <Label className="text-xs">Country Codes (comma separated)</Label>
                      <Input
                        value={rate.countries.join(', ')}
                        onChange={(e) => updateShippingRate(rate.id, 'countries', e.target.value.split(',').map(c => c.trim()))}
                        placeholder="US, CA, GB, AU"
                      />
                    </div>
                  )}

                  {/* Rate Summary */}
                  <div className="flex items-center justify-between pt-3 border-t border-gray-100 dark:border-gray-700">
                    <div className="flex items-center gap-4 text-xs text-muted-foreground dark:text-gray-400">
                      <div className="flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {rate.delivery_days_min}-{rate.delivery_days_max} days
                      </div>
                      <div className="flex items-center gap-1">
                        <MapPin className="w-3 h-3" />
                        {rate.countries[0] === '*' ? 'All countries' : `${rate.countries.length} countries`}
                      </div>
                      {rate.price === 0 && (
                        <div className="flex items-center gap-1">
                          <Zap className="w-3 h-3" />
                          Free shipping
                        </div>
                      )}
                      {enableTranslations && rate.translations && Object.keys(rate.translations).length > 0 && (
                        <div className="flex items-center gap-1">
                          <Globe className="w-3 h-3" />
                          {Object.keys(rate.translations).length} translations
                        </div>
                      )}
                    </div>
                    <div className="text-right">
                      <div className="text-lg font-bold text-gray-900 dark:text-gray-100">
                        ${rate.price.toFixed(2)}
                      </div>
                      {rate.free_shipping_threshold && rate.price > 0 && (
                        <div className="text-xs text-muted-foreground dark:text-gray-400">
                          Free over ${rate.free_shipping_threshold}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Empty State for Shipping Rates */}
          {shippingRates.length === 0 && (
            <div className="text-center py-8 border-2 border-dashed rounded-lg">
              <Truck className="w-12 h-12 text-muted-foreground mx-auto mb-3" />
              <p className="text-muted-foreground">No shipping rates configured</p>
              <p className="text-sm text-muted-foreground mt-1">
                Add shipping rates to offer different delivery options
              </p>
              <Button
                onClick={addShippingRate}
                variant="outline"
                className="mt-4"
              >
                <Plus className="w-4 h-4 mr-2" />
                Add First Shipping Rate
              </Button>
            </div>
          )}
        </CardContent>
      )}
    </Card>
  );
}