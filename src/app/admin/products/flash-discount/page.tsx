'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Textarea } from '@/components/ui/textarea';
import { Loader2, Save, Plus, Trash2, Eye, EyeOff, Calendar, Tag, Percent, DollarSign, Clock, Zap, ShoppingCart, LogOut, ArrowLeft } from 'lucide-react';
import { toast } from 'sonner';
import { useParams, useSearchParams } from 'next/navigation';

interface Language {
  language_id: number;
  code: string;
  name: string;
  is_active: boolean;
}

interface Product {
  product_id: number;
  name: string;
  base_name: string;
  sku: string;
  price: number;
  base_price: number;
}

interface FlashDiscount {
  flash_id?: number;
  product_id: number;
  percentage_discount?: number;
  fixed_discount?: number;
  duration_minutes: number;
  trigger_condition: 'on_page_load' | 'add_to_cart' | 'exit_intent';
  message: string;
  is_active: boolean;
  start_date?: string;
  end_date?: string;
  translations?: FlashDiscountTranslation[];
  product?: Product;
}

interface FlashDiscountTranslation {
  translation_id?: number;
  flash_id?: number;
  language_id: number;
  message: string;
  language_code?: string;
  language_name?: string;
}

const FlashDiscounts = () => {
  const router = useRouter();
  const [languages, setLanguages] = useState<Language[]>([]);
  const [currentProduct, setCurrentProduct] = useState<Product | null>(null);
  const [currentLanguage, setCurrentLanguage] = useState('en');
  const [flashDiscounts, setFlashDiscounts] = useState<FlashDiscount[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [activeTab, setActiveTab] = useState('list');
console.log('check data:-',flashDiscounts);
  const searchParams = useSearchParams();
  const productId = searchParams.get("product_id");
  
  const [newFlashDiscount, setNewFlashDiscount] = useState<FlashDiscount>({
    product_id: 0,
    percentage_discount: undefined,
    fixed_discount: undefined,
    duration_minutes: 30,
    trigger_condition: 'on_page_load',
    message: 'Limited time offer! Get this special discount now!',
    is_active: true,
    start_date: '',
    end_date: '',
    translations: []
  });

  const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000';

  const triggerConditions = [
    { value: 'on_page_load', label: 'On Page Load', icon: '⚡', description: 'Show when product page loads' },
    { value: 'add_to_cart', label: 'Add to Cart', icon: '🛒', description: 'Show when item is added to cart' },
    { value: 'exit_intent', label: 'Exit Intent', icon: '👋', description: 'Show when user tries to leave' }
  ];

  // Fetch single product
const fetchProduct = async (id: number) => {
  try {
    const res = await fetch(`${API_URL}/api/products/${id}`);
    if (!res.ok) throw new Error("Failed to fetch product");

    const result = await res.json();


    const product = result.data; // ✅ unwrap nested data

    if (product && product.product_id) {
      setCurrentProduct(product);
      setNewFlashDiscount(prev => ({
        ...prev,
        product_id: product.product_id,
      }));
    } else {
      throw new Error("Invalid product data received");
    }
  } catch (error) {
    console.error("Error fetching product:", error);
    toast.error("Failed to load product");
  }
};


  // Fetch languages
  const fetchLanguages = async () => {
    try {
      const res = await fetch(`${API_URL}/api/languages`);
      if (!res.ok) throw new Error("Failed to fetch languages");
      const data = await res.json();
      const langs = Array.isArray(data) ? data : data.languages || [];
      const activeLanguages = langs.filter((l: Language) => l.is_active);
      setLanguages(activeLanguages);
      
      // Initialize translations for all languages
      const initialTranslations = activeLanguages.map(lang => ({
        language_id: lang.language_id,
        message: ''
      }));
      
      setNewFlashDiscount(prev => ({
        ...prev,
        translations: initialTranslations
      }));
    } catch (err: any) {
      console.error("Error fetching languages:", err);
      toast.error("Failed to load languages");
    }
  };

  // Fetch flash discounts
const fetchFlashDiscounts = async () => {
  setIsLoading(true);
  try {
    const res = await fetch(`${API_URL}/api/discount-tiers/flash-discounts/${productId}`);

    if (!res.ok) throw new Error("Failed to fetch discount tiers");

    const data = await res.json();
    console.log('check response data:-', data);

    // Always set array
    setFlashDiscounts(Array.isArray(data) ? data : []);
  } catch (error) {
    console.error("Error:", error);
    toast.error("Failed to load discount tiers");
    setFlashDiscounts([]);
  } finally {
    setIsLoading(false);
  }
};


  // Handle back to products
  const handleBackToProducts = () => {
    router.push('/admin/products');
  };
console.log('productId-',productId);
  // Initialize with product data
  useEffect(() => {
    fetchLanguages();
    
    if (productId) {
      const productIdNum = parseInt(productId);
      if (!isNaN(productIdNum)) {
        fetchProduct(productIdNum);
        setActiveTab('create');
      }
    }
    
    fetchFlashDiscounts();
  }, [productId]);

  // Get English translation
  const getEnglishTranslation = (discount: FlashDiscount) => {
    if (discount.translations) {
      return discount.translations.find(t => t.language_code === 'en') || discount.translations[0];
    }
    return { message: discount.message };
  };

  // Get current language translation
  const getCurrentTranslation = (discount: FlashDiscount) => {
    if (discount.translations) {
      return discount.translations.find(t => t.language_code === currentLanguage) || 
             discount.translations.find(t => t.language_code === 'en') || 
             discount.translations[0];
    }
    return { message: discount.message };
  };

  const handleTranslationChange = (languageId: number, value: string) => {
    setNewFlashDiscount(prev => ({
      ...prev,
      translations: prev.translations?.map(trans => 
        trans.language_id === languageId ? { ...trans, message: value } : trans
      ) || []
    }));
  };

  const handleCreateFlashDiscount = async () => {
    // Validation
    if (!newFlashDiscount.product_id) {
      toast.error('Please select a product');
      return;
    }

    if (!newFlashDiscount.percentage_discount && !newFlashDiscount.fixed_discount) {
      toast.error('Please enter either percentage or fixed discount');
      return;
    }

    if (newFlashDiscount.percentage_discount && newFlashDiscount.fixed_discount) {
      toast.error('Please enter only one type of discount (percentage or fixed)');
      return;
    }

    // Check English translation
    const englishTranslation = newFlashDiscount.translations?.find(t => {
      const lang = languages.find(l => l.language_id === t.language_id);
      return lang?.code === 'en';
    });

    if (!englishTranslation?.message.trim()) {
      toast.error('Please enter message in English');
      return;
    }

    try {
      setIsSaving(true);
      
      const payload = {
        ...newFlashDiscount,
        // Set main message from English translation
        message: englishTranslation.message,
        // Ensure numbers are properly formatted
        start_date: newFlashDiscount.start_date || null,
      end_date: newFlashDiscount.end_date || null,
       percentage_discount: newFlashDiscount.percentage_discount ? parseFloat(newFlashDiscount.percentage_discount.toString()) : null,
      fixed_discount: newFlashDiscount.fixed_discount ? parseFloat(newFlashDiscount.fixed_discount.toString()) : null,
      duration_minutes: parseInt(newFlashDiscount.duration_minutes.toString()),
    };

    console.log('Sending payload:', payload);
      // Use POST /api/flash-discounts
      const response = await fetch(`${API_URL}/api/discount-tiers/flash-discounts`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      const result = await response.json();
      console.log('Backend response:', result);

      if (result.success) {
        toast.success('Flash discount created successfully!');
        setActiveTab('list');
        fetchFlashDiscounts();
        // Reset form but keep the same product
        const initialTranslations = languages.map(lang => ({
          language_id: lang.language_id,
          message: ''
        }));
        
        setNewFlashDiscount({
          product_id: newFlashDiscount.product_id, // Keep same product
          percentage_discount: undefined,
          fixed_discount: undefined,
          duration_minutes: 30,
          trigger_condition: 'on_page_load',
          message: 'Limited time offer! Get this special discount now!',
          is_active: true,
          start_date: '',
          end_date: '',
          translations: initialTranslations
        });
      } else {
        throw new Error(result.message || 'Failed to create flash discount');
      }
    } catch (error: any) {
      console.error('Error creating flash discount:', error);
      toast.error(error.message || 'Failed to create flash discount');
    } finally {
      setIsSaving(false);
    }
  };

  const handleToggleActive = async (flashId: number, isActive: boolean) => {
    try {
      // Use PUT /api/flash-discounts/:id
      const response = await fetch(`${API_URL}/api/discount-tiers/flash-discounts/${flashId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ is_active: isActive }),
      });

      const result = await response.json();
    console.log('Toggle response:', result);

      if (result.success) {
        toast.success(`Flash discount ${isActive ? 'activated' : 'deactivated'} successfully!`);
        fetchFlashDiscounts();
      } else {
        throw new Error(result.message || 'Failed to update flash discount');
      }
    } catch (error: any) {
      console.error('Error updating flash discount:', error);
      toast.error(error.message || 'Failed to update flash discount');
    }
  };

  const handleDeleteFlashDiscount = async (flashId: number) => {
    if (!confirm('Are you sure you want to delete this flash discount?')) return;

    try {
      // Use DELETE /api/flash-discounts/:id
      const response = await fetch(`${API_URL}/api/discount-tiers/flash-discounts/${flashId}`, {
        method: 'DELETE',
      });

      const result = await response.json();
    console.log('Delete response:', result);
      if (result.success) {
        toast.success('Flash discount deleted successfully!');
        fetchFlashDiscounts();
      } else {
        throw new Error(result.message || 'Failed to delete flash discount');
      }
    } catch (error: any) {
      console.error('Error deleting flash discount:', error);
      toast.error(error.message || 'Failed to delete flash discount');
    }
  };

  const getTriggerIcon = (condition: string) => {
    return triggerConditions.find(t => t.value === condition)?.icon || '⚡';
  };

  const getTriggerLabel = (condition: string) => {
    return triggerConditions.find(t => t.value === condition)?.label || condition;
  };

  const getTriggerDescription = (condition: string) => {
    return triggerConditions.find(t => t.value === condition)?.description || '';
  };

  const formatDiscountValue = (discount: FlashDiscount) => {
    if (discount.percentage_discount) {
      return `${discount.percentage_discount}% OFF`;
    } else if (discount.fixed_discount) {
      return `$${discount.fixed_discount} OFF`;
    }
    return 'No discount';
  };

  if (isLoading && flashDiscounts.length === 0) {
    return (
      <div className="min-h-screen bg-background p-6 flex items-center justify-center">
        <div className="flex items-center gap-2">
          <Loader2 className="h-6 w-6 animate-spin" />
          <span>Loading flash discounts...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Button
                variant="outline"
                size="icon"
                onClick={handleBackToProducts}
                className="h-8 w-8"
              >
                <ArrowLeft className="h-4 w-4" />
              </Button>
              <div>
                <h1 className="text-3xl font-bold text-foreground">
                  Flash Discounts
                  {currentProduct && ` for ${currentProduct.name}`}
                </h1>
                <p className="text-muted-foreground">
                  {currentProduct 
                    ? `Create time-limited discounts for ${currentProduct.name}`
                    : 'Create time-limited discounts that trigger based on user behavior'
                  }
                </p>
                {currentProduct && (
                  <div className="flex items-center gap-2 mt-1 text-sm text-muted-foreground">
                    <span>SKU: {currentProduct.sku}</span>
                    <span>•</span>
                    <span>Price: ${currentProduct.price}</span>
                  </div>
                )}
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Zap className="h-5 w-5 text-yellow-500" />
              <Select value={currentLanguage} onValueChange={setCurrentLanguage}>
                <SelectTrigger className="w-32">
                  <SelectValue placeholder="Language" />
                </SelectTrigger>
                <SelectContent>
                  {languages.map(language => (
                    <SelectItem key={language.code} value={language.code}>
                      {language.name} {language.code === 'en' && '★'}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="list">
              Flash Discounts {currentProduct && `for ${currentProduct.name}`}
            </TabsTrigger>
            <TabsTrigger value="create">
              Create New Flash Discount {currentProduct && `for ${currentProduct.name}`}
            </TabsTrigger>
          </TabsList>

          {/* Flash Discounts List */}
          <TabsContent value="list" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>
                  {currentProduct 
                    ? `Flash Discounts for ${currentProduct.name}`
                    : 'Active Flash Discounts'
                  }
                </CardTitle>
                <CardDescription>
                  {currentProduct
                    ? `Manage time-limited promotional discounts for ${currentProduct.name}`
                    : 'Manage all your time-limited promotional discounts'
                  }
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      {!currentProduct && <TableHead>Product</TableHead>}
                      <TableHead>Discount</TableHead>
                      <TableHead>Trigger</TableHead>
                      <TableHead>Duration</TableHead>
                      <TableHead>Message ({currentLanguage.toUpperCase()})</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Dates</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                   {!flashDiscounts || !Array.isArray(flashDiscounts) || flashDiscounts.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={currentProduct ? 7 : 8} className="text-center py-8 text-muted-foreground">
                          <Zap className="h-12 w-12 mx-auto mb-4 opacity-50" />
                          <p>No flash discounts yet</p>
                          <p className="text-sm">Create your first flash discount above</p>
                        </TableCell>
                      </TableRow>
                    ) : (
                      flashDiscounts.map((discount) => {
                        if (!discount) return null;
                        const currentTranslation = getCurrentTranslation(discount);
                        
                        return (
                          <TableRow key={discount.flash_id}>
                            {!currentProduct && (
                              <TableCell className="font-medium">
                                {discount.product?.name || `Product #${discount.product_id}`}
                                {discount.product && (
                                  <div className="text-xs text-muted-foreground">
                                    SKU: {discount.product.sku}
                                  </div>
                                )}
                              </TableCell>
                            )}
                            <TableCell>
                              <Badge variant="outline" className="flex items-center gap-1 w-fit">
                                {formatDiscountValue(discount)}
                              </Badge>
                            </TableCell>
                            <TableCell>
                              <div className="flex items-center gap-2">
                                <span className="text-lg">{getTriggerIcon(discount.trigger_condition)}</span>
                                <div>
                                  <div className="text-sm font-medium">{getTriggerLabel(discount.trigger_condition)}</div>
                                  <div className="text-xs text-muted-foreground">
                                    {getTriggerDescription(discount.trigger_condition)}
                                  </div>
                                </div>
                              </div>
                            </TableCell>
                            <TableCell>
                              <div className="flex items-center gap-2">
                                <Clock className="h-4 w-4 text-muted-foreground" />
                                <span>{discount.duration_minutes} min</span>
                              </div>
                            </TableCell>
                            <TableCell className="max-w-xs">
                              <div className="text-sm truncate" title={currentTranslation.message}>
                                {currentTranslation.message}
                              </div>
                              {currentTranslation.language_code && currentTranslation.language_code !== 'en' && (
                                <div className="text-xs text-muted-foreground mt-1">
                                  EN: {getEnglishTranslation(discount).message}
                                </div>
                              )}
                            </TableCell>
                            <TableCell>
                              <div className="flex items-center gap-2">
                                <Switch
                                  checked={discount.is_active}
                                  onCheckedChange={(checked) => 
                                    handleToggleActive(discount.flash_id!, checked)
                                  }
                                />
                                <span className={discount.is_active ? 'text-green-600' : 'text-gray-500'}>
                                  {discount.is_active ? 'Active' : 'Inactive'}
                                </span>
                              </div>
                            </TableCell>
                            <TableCell>
                              <div className="text-xs space-y-1">
                                <div>Start: {discount.start_date || 'Immediate'}</div>
                                <div>End: {discount.end_date || 'No end'}</div>
                              </div>
                            </TableCell>
                            <TableCell>
                              <div className="flex items-center gap-2">
                                <Button
                                  variant="outline"
                                  size="icon"
                                  onClick={() => handleDeleteFlashDiscount(discount.flash_id!)}
                                  className="h-8 w-8 text-red-600 hover:text-red-700 hover:bg-red-50"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              </div>
                            </TableCell>
                          </TableRow>
                        );
                      })
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Create New Flash Discount */}
          <TabsContent value="create" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Zap className="h-5 w-5 text-yellow-500" />
                  Create New Flash Discount
                  {currentProduct && ` for ${currentProduct.name}`}
                </CardTitle>
                <CardDescription>
                  {currentProduct
                    ? `Set up time-limited discounts for ${currentProduct.name} that trigger based on user behavior`
                    : 'Set up time-limited discounts that trigger based on user behavior'
                  }
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Product Information */}
                {currentProduct && (
                  <div className="space-y-4">
                    <h3 className="text-lg font-medium">Product Information</h3>
                    <div className="p-4 border rounded-lg bg-muted/50">
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div>
                          <Label className="text-sm font-medium">Product Name</Label>
                          <p className="text-sm">{currentProduct.base_name}</p>
                        </div>
                        <div>
                          <Label className="text-sm font-medium">SKU</Label>
                          <p className="text-sm">{currentProduct.sku}</p>
                        </div>
                        <div>
                          <Label className="text-sm font-medium">Current Price</Label>
                          <p className="text-sm">${currentProduct.base_price}</p>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Discount Configuration */}
                <div className="space-y-4">
                  <h3 className="text-lg font-medium">Discount Configuration</h3>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="percentageDiscount">Percentage Discount</Label>
                      <div className="flex gap-2">
                        <Input
                          id="percentageDiscount"
                          type="number"
                          step="0.01"
                          min="0"
                          max="100"
                          value={newFlashDiscount.percentage_discount || ''}
                          onChange={(e) => setNewFlashDiscount(prev => ({ 
                            ...prev, 
                            percentage_discount: e.target.value ? parseFloat(e.target.value) : undefined,
                            fixed_discount: e.target.value ? undefined : prev.fixed_discount
                          }))}
                          placeholder="0.00"
                        />
                        <div className="flex items-center px-3 border rounded-md bg-muted">
                          <Percent className="h-4 w-4" />
                        </div>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="fixedDiscount">Fixed Discount</Label>
                      <div className="flex gap-2">
                        <Input
                          id="fixedDiscount"
                          type="number"
                          step="0.01"
                          min="0"
                          value={newFlashDiscount.fixed_discount || ''}
                          onChange={(e) => setNewFlashDiscount(prev => ({ 
                            ...prev, 
                            fixed_discount: e.target.value ? parseFloat(e.target.value) : undefined,
                            percentage_discount: e.target.value ? undefined : prev.percentage_discount
                          }))}
                          placeholder="0.00"
                        />
                        <div className="flex items-center px-3 border rounded-md bg-muted">
                          <DollarSign className="h-4 w-4" />
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="duration">Duration (Minutes) *</Label>
                    <div className="flex gap-2">
                      <Input
                        id="duration"
                        type="number"
                        min="1"
                        max="1440"
                        value={newFlashDiscount.duration_minutes}
                        onChange={(e) => setNewFlashDiscount(prev => ({ 
                          ...prev, 
                          duration_minutes: parseInt(e.target.value) || 30 
                        }))}
                        placeholder="30"
                      />
                      <div className="flex items-center px-3 border rounded-md bg-muted">
                        <Clock className="h-4 w-4" />
                      </div>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      How long the discount will be available after triggering
                    </p>
                  </div>
                </div>

                {/* Trigger Configuration */}
                <div className="space-y-4">
                  <h3 className="text-lg font-medium">Trigger Configuration</h3>
                  
                  <div className="space-y-2">
                    <Label>When to Show the Discount</Label>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      {triggerConditions.map(condition => (
                        <div
                          key={condition.value}
                          className={`border rounded-lg p-4 cursor-pointer transition-all ${
                            newFlashDiscount.trigger_condition === condition.value
                              ? 'border-primary bg-primary/5'
                              : 'border-muted hover:border-primary/50'
                          }`}
                          onClick={() => setNewFlashDiscount(prev => ({ 
                            ...prev, 
                            trigger_condition: condition.value as any 
                          }))}
                        >
                          <div className="flex items-center gap-3">
                            <div className="text-2xl">{condition.icon}</div>
                            <div>
                              <div className="font-medium">{condition.label}</div>
                              <div className="text-xs text-muted-foreground">
                                {condition.description}
                              </div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Multi-language Messages */}
                {languages.length > 0 && (
                  <div className="space-y-4">
                    <h3 className="text-lg font-medium">Discount Messages</h3>
                    <Tabs defaultValue="en" className="w-full">
                      <TabsList className="grid w-full grid-cols-4">
                        {languages.map(language => (
                          <TabsTrigger key={language.code} value={language.code}>
                            {language.name}
                            {language.code === 'en' && ' ★'}
                          </TabsTrigger>
                        ))}
                      </TabsList>
                      {languages.map(language => {
                        const translation = newFlashDiscount.translations?.find(t => {
                          const lang = languages.find(l => l.language_id === t.language_id);
                          return lang?.code === language.code;
                        });

                        return (
                          <TabsContent key={language.code} value={language.code} className="space-y-4">
                            <div className="space-y-2">
                              <Label htmlFor={`message-${language.code}`}>
                                Discount Message ({language.name})
                                {language.code === 'en' && <span className="text-red-500 ml-1">*</span>}
                              </Label>
                              <Textarea
                                id={`message-${language.code}`}
                                value={translation?.message || ''}
                                onChange={(e) => handleTranslationChange(translation?.language_id!, e.target.value)}
                                placeholder={`Enter discount message in ${language.name}...`}
                                rows={3}
                                className={language.code === 'en' ? 'border-red-200' : ''}
                              />
                              {language.code === 'en' && (
                                <p className="text-xs text-red-500">English message is required</p>
                              )}
                              <p className="text-xs text-muted-foreground">
                                This message will be shown to users when the discount triggers
                              </p>
                            </div>

                            {/* Preview */}
                            <div className="space-y-2">
                              <Label>Preview</Label>
                              <div className="p-4 border rounded-lg bg-yellow-50 border-yellow-200">
                                <div className="flex items-center gap-2 mb-2">
                                  <Zap className="h-4 w-4 text-yellow-600" />
                                  <span className="font-medium text-yellow-800">Flash Sale!</span>
                                </div>
                                <p className="text-yellow-700 text-sm">
                                  {translation?.message || 'Your discount message will appear here...'}
                                </p>
                                <div className="flex items-center justify-between mt-3">
                                  <span className="text-xs text-yellow-600">
                                    {newFlashDiscount.duration_minutes} minutes remaining
                                  </span>
                                  <Button size="sm" className="bg-yellow-600 hover:bg-yellow-700 text-white">
                                    Claim Offer
                                  </Button>
                                </div>
                              </div>
                            </div>
                          </TabsContent>
                        );
                      })}
                    </Tabs>
                  </div>
                )}

                {/* Date Range */}
                <div className="space-y-4">
                  <h3 className="text-lg font-medium">Schedule</h3>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="startDate">Start Date (Optional)</Label>
                      <Input
  id="startDate"
  type="date"  // Changed from datetime-local
  value={newFlashDiscount.start_date || ''}
  onChange={(e) => setNewFlashDiscount(prev => ({ ...prev, start_date: e.target.value }))}
/>
                      <p className="text-xs text-muted-foreground">
                        Leave empty to start immediately
                      </p>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="endDate">End Date (Optional)</Label>
                     <Input
  id="endDate"
  type="date"  // Changed from datetime-local
  value={newFlashDiscount.end_date || ''}
  onChange={(e) => setNewFlashDiscount(prev => ({ ...prev, end_date: e.target.value }))}
/>
                      <p className="text-xs text-muted-foreground">
                        Leave empty for no end date
                      </p>
                    </div>
                  </div>
                </div>

                {/* Status */}
                <div className="space-y-2">
                  <div className="flex items-center space-x-2">
                    <Switch
                      id="isActive"
                      checked={newFlashDiscount.is_active}
                      onCheckedChange={(checked) => 
                        setNewFlashDiscount(prev => ({ ...prev, is_active: checked }))
                      }
                    />
                    <Label htmlFor="isActive" className="flex items-center gap-2">
                      <Eye className="h-4 w-4" />
                      Active Flash Discount
                    </Label>
                  </div>
                </div>

                {/* Submit Button */}
                <Button
                  onClick={handleCreateFlashDiscount}
                  disabled={isSaving || !newFlashDiscount.product_id}
                  className="w-full flex items-center gap-2"
                >
                  {isSaving ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Zap className="h-4 w-4" />
                  )}
                  {isSaving ? 'Creating...' : 'Create Flash Discount'}
                </Button>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

export default FlashDiscounts;