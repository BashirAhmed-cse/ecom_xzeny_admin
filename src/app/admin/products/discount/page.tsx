'use client';

import React, { useState, useEffect } from 'react';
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
import { Loader2, Save, Plus, Trash2, Eye, EyeOff, Calendar, Tag, Percent, DollarSign, Truck, Book, Copy, Languages, Edit } from 'lucide-react';
import { toast } from 'sonner';

interface Language {
  language_id: number;
  code: string;
  name: string;
  is_active: boolean;
}

interface DiscountTier {
  tier_id?: number;
  Discount_APPLY_type: 'CODE' | 'AUTO';
  discount_code?: string | null;
  type: 'amount_off_products' | 'buy_x_get_y' | 'amount_off_order' | 'free_shipping';
  min_quantity?: number | null;
  max_quantity?: number | null;
  percentage_discount?: number | null;
  fixed_discount?: number | null;
  price_per_unit?: number | string | null;
  free_ebook: boolean;
  free_shipping: boolean;
  label: string;
  description: string;
  is_active: boolean;
  start_date?: string | null;
  end_date?: string | null;
  translations?: DiscountTierTranslation[];
  amounts?: DiscountAmount[];
}

interface DiscountTierTranslation {
  translation_id?: number;
  tier_id?: number;
  language_id: number;
  label: string;
  description: string;
  language_code?: string;
  language_name?: string;
}

interface DiscountAmount {
  amount_id?: number;
  discount_id?: number;
  amount_type: 'fixed' | 'percentage';
  value: number;
  applies_to: 'each_item' | 'total';
}

const ProductDiscounts = () => {
  const [languages, setLanguages] = useState<Language[]>([]);
  const [currentLanguage, setCurrentLanguage] = useState('en');
  const [discountTiers, setDiscountTiers] = useState<DiscountTier[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [activeTab, setActiveTab] = useState('list');
  const [editingTier, setEditingTier] = useState<DiscountTier | null>(null);

  const [newDiscountTier, setNewDiscountTier] = useState<DiscountTier>({
    Discount_APPLY_type: 'AUTO',
    discount_code: '',
    type: 'amount_off_products',
    min_quantity: undefined,
    max_quantity: undefined,
    percentage_discount: undefined,
    fixed_discount: undefined,
    price_per_unit: undefined,
    free_ebook: false,
    free_shipping: false,
    label: '',
    description: '',
    is_active: true,
    start_date: '',
    end_date: '',
    translations: [],
    amounts: []
  });

  const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3009';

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
        label: '',
        description: ''
      }));
      
      setNewDiscountTier(prev => ({
        ...prev,
        translations: initialTranslations
      }));
    } catch (err: any) {
      console.error("Error fetching languages:", err);
      toast.error("Failed to load languages");
    }
  };

  // Fetch discount tiers
  const fetchDiscountTiers = async () => {
    setIsLoading(true);
    try {
      const res = await fetch(`${API_URL}/api/discount-tiers`);
      if (!res.ok) throw new Error("Failed to fetch discount tiers");
      const data = await res.json();
      console.log('check admin discount:-', data);
      if (data.success) {
        // Transform the data to handle null values and ensure consistent structure
        const transformedTiers = data.data.map((tier: any) => ({
          ...tier,
          percentage_discount: tier.percentage_discount !== null ? tier.percentage_discount : undefined,
          fixed_discount: tier.fixed_discount !== null ? tier.fixed_discount : undefined,
          price_per_unit: tier.price_per_unit !== null ? tier.price_per_unit : undefined,
          min_quantity: tier.min_quantity !== null ? tier.min_quantity : undefined,
          max_quantity: tier.max_quantity !== null ? tier.max_quantity : undefined,
          start_date: tier.start_date !== null ? tier.start_date : undefined,
          end_date: tier.end_date !== null ? tier.end_date : undefined,
          discount_code: tier.discount_code !== null ? tier.discount_code : undefined,
          // Ensure amounts array is properly structured
          amounts: tier.amounts && Array.isArray(tier.amounts) ? tier.amounts : []
        }));
        setDiscountTiers(transformedTiers);
      }
    } catch (error) {
      console.error("Error fetching discount tiers:", error);
      toast.error("Failed to load discount tiers");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchLanguages();
    fetchDiscountTiers();
  }, []);

  const discountTypes = [
    { value: 'amount_off_products', label: 'Amount Off Products', icon: '💰' },
    { value: 'buy_x_get_y', label: 'Buy X Get Y', icon: '🛒' },
    { value: 'amount_off_order', label: 'Amount Off Order', icon: '🎯' },
    { value: 'free_shipping', label: 'Free Shipping', icon: '🚚' }
  ];

  const applyTypes = [
    { value: 'AUTO', label: 'Auto Apply' },
    { value: 'CODE', label: 'Discount Code' }
  ];

  const amountTypes = [
    { value: 'fixed', label: 'Fixed Amount' },
    { value: 'percentage', label: 'Percentage' }
  ];

  const appliesToOptions = [
    { value: 'each_item', label: 'Each Item' },
    { value: 'total', label: 'Order Total' }
  ];

  // Get English translation
  const getEnglishTranslation = (tier: DiscountTier) => {
    if (tier.translations) {
      return tier.translations.find(t => t.language_code === 'en') || tier.translations[0];
    }
    return { label: tier.label, description: tier.description };
  };

  // Get current language translation
  const getCurrentTranslation = (tier: DiscountTier) => {
    if (tier.translations) {
      return tier.translations.find(t => t.language_code === currentLanguage) || 
             tier.translations.find(t => t.language_code === 'en') || 
             tier.translations[0];
    }
    return { label: tier.label, description: tier.description };
  };

  const handleAddDiscountAmount = () => {
    const targetTier = editingTier || newDiscountTier;
    const updateFunction = editingTier ? setEditingTier : setNewDiscountTier;
    
    updateFunction(prev => ({
      ...prev!,
      amounts: [
        ...(prev!.amounts || []),
        {
          amount_type: 'fixed',
          value: 0,
          applies_to: 'each_item'
        }
      ]
    }));
  };

  const handleRemoveDiscountAmount = (index: number) => {
    const targetTier = editingTier || newDiscountTier;
    const updateFunction = editingTier ? setEditingTier : setNewDiscountTier;
    
    updateFunction(prev => ({
      ...prev!,
      amounts: prev!.amounts?.filter((_, i) => i !== index) || []
    }));
  };

  const handleUpdateDiscountAmount = (index: number, field: string, value: any) => {
    const targetTier = editingTier || newDiscountTier;
    const updateFunction = editingTier ? setEditingTier : setNewDiscountTier;
    
    updateFunction(prev => ({
      ...prev!,
      amounts: prev!.amounts?.map((amount, i) => 
        i === index ? { ...amount, [field]: value } : amount
      ) || []
    }));
  };

  const handleTranslationChange = (languageId: number, field: string, value: string) => {
    const targetTier = editingTier || newDiscountTier;
    const updateFunction = editingTier ? setEditingTier : setNewDiscountTier;
    
    updateFunction(prev => ({
      ...prev!,
      translations: prev!.translations?.map(trans => 
        trans.language_id === languageId ? { ...trans, [field]: value } : trans
      ) || []
    }));
  };

  const generateDiscountCode = () => {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let code = '';
    for (let i = 0; i < 8; i++) {
      code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    
    if (editingTier) {
      setEditingTier(prev => ({ ...prev!, discount_code: code }));
    } else {
      setNewDiscountTier(prev => ({ ...prev, discount_code: code }));
    }
  };

  // Handle edit discount tier
  const handleEditDiscountTier = (tier: DiscountTier) => {
    // Transform the tier data for editing
    const tierForEdit = {
      ...tier,
      percentage_discount: tier.percentage_discount !== null ? tier.percentage_discount : undefined,
      fixed_discount: tier.fixed_discount !== null ? tier.fixed_discount : undefined,
      price_per_unit: tier.price_per_unit !== null ? tier.price_per_unit : undefined,
      min_quantity: tier.min_quantity !== null ? tier.min_quantity : undefined,
      max_quantity: tier.max_quantity !== null ? tier.max_quantity : undefined,
      start_date: tier.start_date ? tier.start_date.split('T')[0] : '',
      end_date: tier.end_date ? tier.end_date.split('T')[0] : '',
      discount_code: tier.discount_code || '',
      amounts: tier.amounts && Array.isArray(tier.amounts) ? tier.amounts : [],
      translations: tier.translations || languages.map(lang => ({
        language_id: lang.language_id,
        label: '',
        description: ''
      }))
    };
    
    setEditingTier(tierForEdit);
    setActiveTab('create');
  };

  // Handle update discount tier
  const handleUpdateDiscountTier = async () => {
    if (!editingTier) return;

    // Validation - Check English translation
    const englishTranslation = editingTier.translations?.find(t => {
      const lang = languages.find(l => l.language_id === t.language_id);
      return lang?.code === 'en';
    });

    if (!englishTranslation?.label.trim()) {
      toast.error('Please enter discount label in English');
      return;
    }

    if (editingTier.Discount_APPLY_type === 'CODE' && !editingTier.discount_code?.trim()) {
      toast.error('Please enter a discount code');
      return;
    }

    try {
      setIsSaving(true);
      
      // Prepare payload with proper null handling
      const payload = {
        ...editingTier,
        // Set main label and description from English translation
        label: englishTranslation.label,
        description: englishTranslation.description,
        // Convert empty strings to null for database consistency
        percentage_discount: editingTier.percentage_discount || null,
        fixed_discount: editingTier.fixed_discount || null,
        price_per_unit: editingTier.price_per_unit || null,
        min_quantity: editingTier.min_quantity || null,
        max_quantity: editingTier.max_quantity || null,
        start_date: editingTier.start_date || null,
        end_date: editingTier.end_date || null,
        discount_code: editingTier.Discount_APPLY_type === 'CODE' ? editingTier.discount_code : null,
        // Ensure amounts are properly formatted
        amounts: editingTier.amounts?.map(amount => ({
          ...amount,
          value: parseFloat(amount.value.toString()) || 0
        })) || []
      };

      console.log('Updating discount tier with payload:', payload);

      const response = await fetch(`${API_URL}/api/discount-tiers/${editingTier.tier_id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      const result = await response.json();

      if (result.success) {
        toast.success('Discount tier updated successfully!');
        setActiveTab('list');
        setEditingTier(null);
        fetchDiscountTiers();
      } else {
        throw new Error(result.message || 'Failed to update discount tier');
      }
    } catch (error: any) {
      console.error('Error updating discount tier:', error);
      toast.error(error.message || 'Failed to update discount tier');
    } finally {
      setIsSaving(false);
    }
  };

  const handleCreateDiscountTier = async () => {
    // Validation - Check English translation
    const englishTranslation = newDiscountTier.translations?.find(t => {
      const lang = languages.find(l => l.language_id === t.language_id);
      return lang?.code === 'en';
    });

    if (!englishTranslation?.label.trim()) {
      toast.error('Please enter discount label in English');
      return;
    }

    if (newDiscountTier.Discount_APPLY_type === 'CODE' && !newDiscountTier.discount_code?.trim()) {
      toast.error('Please enter a discount code');
      return;
    }

    try {
      setIsSaving(true);
      
      // Prepare payload with proper null handling
      const payload = {
        ...newDiscountTier,
        // Set main label and description from English translation
        label: englishTranslation.label,
        description: englishTranslation.description,
        // Convert empty strings to null for database consistency
        percentage_discount: newDiscountTier.percentage_discount || null,
        fixed_discount: newDiscountTier.fixed_discount || null,
        price_per_unit: newDiscountTier.price_per_unit || null,
        min_quantity: newDiscountTier.min_quantity || null,
        max_quantity: newDiscountTier.max_quantity || null,
        start_date: newDiscountTier.start_date || null,
        end_date: newDiscountTier.end_date || null,
        discount_code: newDiscountTier.Discount_APPLY_type === 'CODE' ? newDiscountTier.discount_code : null,
        // Ensure amounts are properly formatted
        amounts: newDiscountTier.amounts?.map(amount => ({
          ...amount,
          value: parseFloat(amount.value.toString()) || 0
        })) || []
      };

      console.log('Creating discount tier with payload:', payload);

      const response = await fetch(`${API_URL}/api/discount-tiers`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      const result = await response.json();

      if (result.success) {
        toast.success('Discount tier created successfully!');
        setActiveTab('list');
        fetchDiscountTiers();
        // Reset form
        const initialTranslations = languages.map(lang => ({
          language_id: lang.language_id,
          label: '',
          description: ''
        }));
        
        setNewDiscountTier({
          Discount_APPLY_type: 'AUTO',
          discount_code: '',
          type: 'amount_off_products',
          min_quantity: undefined,
          max_quantity: undefined,
          percentage_discount: undefined,
          fixed_discount: undefined,
          price_per_unit: undefined,
          free_ebook: false,
          free_shipping: false,
          label: '',
          description: '',
          is_active: true,
          start_date: '',
          end_date: '',
          translations: initialTranslations,
          amounts: []
        });
      } else {
        throw new Error(result.message || 'Failed to create discount tier');
      }
    } catch (error: any) {
      console.error('Error creating discount tier:', error);
      toast.error(error.message || 'Failed to create discount tier');
    } finally {
      setIsSaving(false);
    }
  };

  const handleToggleActive = async (tierId: number, isActive: boolean) => {
    try {
      const response = await fetch(`${API_URL}/api/discount-tiers/${tierId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ is_active: isActive }),
      });

      const result = await response.json();

      if (result.success) {
        toast.success(`Discount ${isActive ? 'activated' : 'deactivated'} successfully!`);
        fetchDiscountTiers();
      } else {
        throw new Error(result.message || 'Failed to update discount tier');
      }
    } catch (error: any) {
      console.error('Error updating discount tier:', error);
      toast.error(error.message || 'Failed to update discount tier');
    }
  };

  const handleDeleteDiscountTier = async (tierId: number) => {
    if (!confirm('Are you sure you want to delete this discount tier?')) return;

    try {
      const response = await fetch(`${API_URL}/api/discount-tiers/${tierId}`, {
        method: 'DELETE',
      });

      const result = await response.json();

      if (result.success) {
        toast.success('Discount tier deleted successfully!');
        fetchDiscountTiers();
      } else {
        throw new Error(result.message || 'Failed to delete discount tier');
      }
    } catch (error: any) {
      console.error('Error deleting discount tier:', error);
      toast.error(error.message || 'Failed to delete discount tier');
    }
  };

  const getDiscountTypeIcon = (type: string) => {
    return discountTypes.find(t => t.value === type)?.icon || '💰';
  };

  const getDiscountTypeLabel = (type: string) => {
    return discountTypes.find(t => t.value === type)?.label || type;
  };

  const formatDiscountValue = (tier: DiscountTier) => {
    switch (tier.type) {
      case 'amount_off_products':
        if (tier.amounts && tier.amounts.length > 0) {
          const amount = tier.amounts[0];
          return `${amount.value}${amount.amount_type === 'percentage' ? '%' : '$'} OFF`;
        }
        return tier.percentage_discount 
          ? `${tier.percentage_discount}% OFF` 
          : tier.fixed_discount 
            ? `$${tier.fixed_discount} OFF` 
            : 'Custom Amount';
      case 'buy_x_get_y':
        return `Buy ${tier.min_quantity || 1} Get Discount`;
      case 'amount_off_order':
        return tier.percentage_discount 
          ? `${tier.percentage_discount}% OFF Order` 
          : tier.fixed_discount 
            ? `$${tier.fixed_discount} OFF Order` 
            : 'Custom Amount';
      case 'free_shipping':
        return 'Free Shipping';
      default:
        return 'Discount';
    }
  };

  // Reset form when switching tabs
  const handleTabChange = (value: string) => {
    setActiveTab(value);
    if (value === 'create' && editingTier) {
      setEditingTier(null);
    }
  };

  // Get current tier for form (either new or editing)
  const getCurrentTier = () => {
    return editingTier || newDiscountTier;
  };

  // Update form values based on current tier (new or editing)
  const updateFormValue = (field: string, value: any) => {
    if (editingTier) {
      setEditingTier(prev => ({ ...prev!, [field]: value }));
    } else {
      setNewDiscountTier(prev => ({ ...prev, [field]: value }));
    }
  };

  if (isLoading && discountTiers.length === 0) {
    return (
      <div className="min-h-screen bg-background p-6 flex items-center justify-center">
        <div className="flex items-center gap-2">
          <Loader2 className="h-6 w-6 animate-spin" />
          <span>Loading discount tiers...</span>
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
            <div>
              <h1 className="text-3xl font-bold text-foreground">Product Discounts</h1>
              <p className="text-muted-foreground">
                Manage discount tiers, promo codes, and special offers for your products
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Languages className="h-5 w-5 text-muted-foreground" />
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
        <Tabs value={activeTab} onValueChange={handleTabChange} className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="list">Discount Tiers</TabsTrigger>
            <TabsTrigger value="create">
              {editingTier ? 'Edit Discount' : 'Create New Discount'}
            </TabsTrigger>
          </TabsList>

          {/* Discount Tiers List */}
          <TabsContent value="list" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Discount Tiers</CardTitle>
                <CardDescription>
                  Manage all your discount rules and promotional offers in multiple languages
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Label ({currentLanguage.toUpperCase()})</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead>Apply Type</TableHead>
                      <TableHead>Discount</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Dates</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {discountTiers.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                          <Tag className="h-12 w-12 mx-auto mb-4 opacity-50" />
                          <p>No discount tiers yet</p>
                          <p className="text-sm">Create your first discount tier above</p>
                        </TableCell>
                      </TableRow>
                    ) : (
                      discountTiers.map((tier) => {
                        const currentTranslation = getCurrentTranslation(tier);
                        return (
                          <TableRow key={tier.tier_id}>
                            <TableCell className="font-medium">
                              {currentTranslation.label}
                              {currentTranslation.language_code && currentTranslation.language_code !== 'en' && (
                                <div className="text-xs text-muted-foreground mt-1">
                                  EN: {getEnglishTranslation(tier).label}
                                </div>
                              )}
                            </TableCell>
                            <TableCell>
                              <Badge variant="outline" className="flex items-center gap-1 w-fit">
                                <span>{getDiscountTypeIcon(tier.type)}</span>
                                {getDiscountTypeLabel(tier.type)}
                              </Badge>
                            </TableCell>
                            <TableCell>
                              <Badge variant={tier.Discount_APPLY_type === 'CODE' ? 'default' : 'secondary'}>
                                {tier.Discount_APPLY_type === 'CODE' ? 'Code' : 'Auto'}
                              </Badge>
                              {tier.Discount_APPLY_type === 'CODE' && tier.discount_code && (
                                <div className="text-xs text-muted-foreground mt-1">
                                  Code: {tier.discount_code}
                                </div>
                              )}
                            </TableCell>
                            <TableCell>{formatDiscountValue(tier)}</TableCell>
                            <TableCell>
                              <div className="flex items-center gap-2">
                                <Switch
                                  checked={tier.is_active}
                                  onCheckedChange={(checked) => 
                                    handleToggleActive(tier.tier_id!, checked)
                                  }
                                />
                                <span className={tier.is_active ? 'text-green-600' : 'text-gray-500'}>
                                  {tier.is_active ? 'Active' : 'Inactive'}
                                </span>
                              </div>
                            </TableCell>
                            <TableCell>
                              <div className="text-xs space-y-1">
                                <div>Start: {tier.start_date ? new Date(tier.start_date).toLocaleDateString() : 'No start'}</div>
                                <div>End: {tier.end_date ? new Date(tier.end_date).toLocaleDateString() : 'No end'}</div>
                              </div>
                            </TableCell>
                            <TableCell>
                              <div className="flex items-center gap-2">
                                <Button
                                  variant="outline"
                                  size="icon"
                                  onClick={() => handleEditDiscountTier(tier)}
                                  className="h-8 w-8 text-blue-600 hover:text-blue-700 hover:bg-blue-50"
                                >
                                  <Edit className="h-4 w-4" />
                                </Button>
                                <Button
                                  variant="outline"
                                  size="icon"
                                  onClick={() => handleDeleteDiscountTier(tier.tier_id!)}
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

          {/* Create/Edit Discount */}
          <TabsContent value="create" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  {editingTier ? <Edit className="h-5 w-5" /> : <Plus className="h-5 w-5" />}
                  {editingTier ? 'Edit Discount Tier' : 'Create New Discount Tier'}
                </CardTitle>
                <CardDescription>
                  {editingTier 
                    ? 'Update discount rules for your products and orders in multiple languages'
                    : 'Set up discount rules for your products and orders in multiple languages'
                  }
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Multi-language Translations */}
                {languages.length > 0 && (
                  <div className="space-y-4">
                    <h3 className="text-lg font-medium">Multi-language Content</h3>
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
                        const currentTier = getCurrentTier();
                        const translation = currentTier.translations?.find(t => {
                          const lang = languages.find(l => l.language_id === t.language_id);
                          return lang?.code === language.code;
                        });

                        return (
                          <TabsContent key={language.code} value={language.code} className="space-y-4">
                            <div className="space-y-2">
                              <Label htmlFor={`label-${language.code}`}>
                                Discount Label ({language.name})
                                {language.code === 'en' && <span className="text-red-500 ml-1">*</span>}
                              </Label>
                              <Input
                                id={`label-${language.code}`}
                                value={translation?.label || ''}
                                onChange={(e) => handleTranslationChange(translation?.language_id!, 'label', e.target.value)}
                                placeholder={`Enter label in ${language.name}...`}
                                className={language.code === 'en' ? 'border-red-200' : ''}
                              />
                              {language.code === 'en' && (
                                <p className="text-xs text-red-500">English label is required</p>
                              )}
                            </div>

                            <div className="space-y-2">
                              <Label htmlFor={`description-${language.code}`}>
                                Description ({language.name})
                              </Label>
                              <Textarea
                                id={`description-${language.code}`}
                                value={translation?.description || ''}
                                onChange={(e) => handleTranslationChange(translation?.language_id!, 'description', e.target.value)}
                                placeholder={`Enter description in ${language.name}...`}
                                rows={3}
                              />
                            </div>
                          </TabsContent>
                        );
                      })}
                    </Tabs>
                  </div>
                )}

                {/* Basic Configuration */}
                <div className="space-y-4">
                  <h3 className="text-lg font-medium">Basic Configuration</h3>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="applyType">Apply Type</Label>
                      <Select
                        value={getCurrentTier().Discount_APPLY_type}
                        onValueChange={(value: 'CODE' | 'AUTO') => 
                          updateFormValue('Discount_APPLY_type', value)
                        }
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select apply type" />
                        </SelectTrigger>
                        <SelectContent>
                          {applyTypes.map(type => (
                            <SelectItem key={type.value} value={type.value}>
                              {type.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="type">Discount Type</Label>
                      <Select
                        value={getCurrentTier().type}
                        onValueChange={(value: DiscountTier['type']) => 
                          updateFormValue('type', value)
                        }
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select discount type" />
                        </SelectTrigger>
                        <SelectContent>
                          {discountTypes.map(type => (
                            <SelectItem key={type.value} value={type.value}>
                              <div className="flex items-center gap-2">
                                <span>{type.icon}</span>
                                <span>{type.label}</span>
                              </div>
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  {getCurrentTier().Discount_APPLY_type === 'CODE' && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="discountCode">Discount Code *</Label>
                        <div className="flex gap-2">
                          <Input
                            id="discountCode"
                            value={getCurrentTier().discount_code || ''}
                            onChange={(e) => updateFormValue('discount_code', e.target.value)}
                            placeholder="SUMMER2024"
                          />
                          <Button
                            type="button"
                            variant="outline"
                            onClick={generateDiscountCode}
                            className="flex items-center gap-2"
                          >
                            <Copy className="h-4 w-4" />
                            Generate
                          </Button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Discount Configuration */}
                <div className="space-y-4">
                  <h3 className="text-lg font-medium">Discount Configuration</h3>
                  
                  {/* Dynamic fields based on discount type */}
                  {getCurrentTier().type === 'amount_off_products' && (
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
                            value={getCurrentTier().percentage_discount || ''}
                            onChange={(e) => updateFormValue('percentage_discount', e.target.value ? parseFloat(e.target.value) : undefined)}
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
                            value={getCurrentTier().fixed_discount || ''}
                            onChange={(e) => updateFormValue('fixed_discount', e.target.value ? parseFloat(e.target.value) : undefined)}
                            placeholder="0.00"
                          />
                          <div className="flex items-center px-3 border rounded-md bg-muted">
                            <DollarSign className="h-4 w-4" />
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {getCurrentTier().type === 'buy_x_get_y' && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="minQuantity">Minimum Quantity</Label>
                        <Input
                          id="minQuantity"
                          type="number"
                          min="1"
                          value={getCurrentTier().min_quantity || ''}
                          onChange={(e) => updateFormValue('min_quantity', e.target.value ? parseInt(e.target.value) : undefined)}
                          placeholder="1"
                        />
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="maxQuantity">Maximum Quantity</Label>
                        <Input
                          id="maxQuantity"
                          type="number"
                          min="1"
                          value={getCurrentTier().max_quantity || ''}
                          onChange={(e) => updateFormValue('max_quantity', e.target.value ? parseInt(e.target.value) : undefined)}
                          placeholder="Unlimited"
                        />
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="pricePerUnit">Price Per Unit</Label>
                        <div className="flex gap-2">
                          <Input
                            id="pricePerUnit"
                            type="number"
                            step="0.01"
                            min="0"
                            value={getCurrentTier().price_per_unit || ''}
                            onChange={(e) => updateFormValue('price_per_unit', e.target.value ? parseFloat(e.target.value) : undefined)}
                            placeholder="0.00"
                          />
                          <div className="flex items-center px-3 border rounded-md bg-muted">
                            <DollarSign className="h-4 w-4" />
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {getCurrentTier().type === 'amount_off_order' && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="orderPercentageDiscount">Order Percentage Discount</Label>
                        <div className="flex gap-2">
                          <Input
                            id="orderPercentageDiscount"
                            type="number"
                            step="0.01"
                            min="0"
                            max="100"
                            value={getCurrentTier().percentage_discount || ''}
                            onChange={(e) => updateFormValue('percentage_discount', e.target.value ? parseFloat(e.target.value) : undefined)}
                            placeholder="0.00"
                          />
                          <div className="flex items-center px-3 border rounded-md bg-muted">
                            <Percent className="h-4 w-4" />
                          </div>
                        </div>
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="orderFixedDiscount">Order Fixed Discount</Label>
                        <div className="flex gap-2">
                          <Input
                            id="orderFixedDiscount"
                            type="number"
                            step="0.01"
                            min="0"
                            value={getCurrentTier().fixed_discount || ''}
                            onChange={(e) => updateFormValue('fixed_discount', e.target.value ? parseFloat(e.target.value) : undefined)}
                            placeholder="0.00"
                          />
                          <div className="flex items-center px-3 border rounded-md bg-muted">
                            <DollarSign className="h-4 w-4" />
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Additional Options */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="flex items-center space-x-2">
                      <Switch
                        id="freeShipping"
                        checked={getCurrentTier().free_shipping}
                        onCheckedChange={(checked) => 
                          updateFormValue('free_shipping', checked)
                        }
                      />
                      <Label htmlFor="freeShipping" className="flex items-center gap-2">
                        <Truck className="h-4 w-4" />
                        Free Shipping
                      </Label>
                    </div>

                    <div className="flex items-center space-x-2">
                      <Switch
                        id="freeEbook"
                        checked={getCurrentTier().free_ebook}
                        onCheckedChange={(checked) => 
                          updateFormValue('free_ebook', checked)
                        }
                      />
                      <Label htmlFor="freeEbook" className="flex items-center gap-2">
                        <Book className="h-4 w-4" />
                        Free E-book
                      </Label>
                    </div>
                  </div>
                </div>

                {/* Discount Amounts */}
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-lg font-medium">Discount Amounts</h3>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={handleAddDiscountAmount}
                      className="flex items-center gap-2"
                    >
                      <Plus className="h-4 w-4" />
                      Add Amount
                    </Button>
                  </div>

                  {getCurrentTier().amounts?.map((amount, index) => (
                    <div key={index} className="p-4 border rounded-lg space-y-4">
                      <div className="flex items-center justify-between">
                        <h4 className="font-medium">Amount #{index + 1}</h4>
                        <Button
                          type="button"
                          variant="outline"
                          size="icon"
                          onClick={() => handleRemoveDiscountAmount(index)}
                          className="h-8 w-8 text-red-600 hover:text-red-700 hover:bg-red-50"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div className="space-y-2">
                          <Label>Amount Type</Label>
                          <Select
                            value={amount.amount_type}
                            onValueChange={(value: 'fixed' | 'percentage') => 
                              handleUpdateDiscountAmount(index, 'amount_type', value)
                            }
                          >
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {amountTypes.map(type => (
                                <SelectItem key={type.value} value={type.value}>
                                  {type.label}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>

                        <div className="space-y-2">
                          <Label>Value</Label>
                          <Input
                            type="number"
                            step="0.01"
                            min="0"
                            value={amount.value}
                            onChange={(e) => handleUpdateDiscountAmount(index, 'value', parseFloat(e.target.value) || 0)}
                            placeholder="0.00"
                          />
                        </div>

                        <div className="space-y-2">
                          <Label>Applies To</Label>
                          <Select
                            value={amount.applies_to}
                            onValueChange={(value: 'each_item' | 'total') => 
                              handleUpdateDiscountAmount(index, 'applies_to', value)
                            }
                          >
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {appliesToOptions.map(option => (
                                <SelectItem key={option.value} value={option.value}>
                                  {option.label}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Date Range */}
                <div className="space-y-4">
                  <h3 className="text-lg font-medium">Date Range</h3>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="startDate">Start Date</Label>
                      <Input
                        id="startDate"
                        type="date"
                        value={getCurrentTier().start_date || ''}
                        onChange={(e) => updateFormValue('start_date', e.target.value)}
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="endDate">End Date</Label>
                      <Input
                        id="endDate"
                        type="date"
                        value={getCurrentTier().end_date || ''}
                        onChange={(e) => updateFormValue('end_date', e.target.value)}
                      />
                    </div>
                  </div>
                </div>

                {/* Status */}
                <div className="space-y-2">
                  <div className="flex items-center space-x-2">
                    <Switch
                      id="isActive"
                      checked={getCurrentTier().is_active}
                      onCheckedChange={(checked) => 
                        updateFormValue('is_active', checked)
                      }
                    />
                    <Label htmlFor="isActive" className="flex items-center gap-2">
                      <Eye className="h-4 w-4" />
                      Active Discount
                    </Label>
                  </div>
                </div>

                {/* Submit Button */}
                <div className="flex gap-3">
                  {editingTier && (
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => {
                        setEditingTier(null);
                        setActiveTab('list');
                      }}
                      className="flex-1"
                    >
                      Cancel
                    </Button>
                  )}
                  <Button
                    onClick={editingTier ? handleUpdateDiscountTier : handleCreateDiscountTier}
                    disabled={isSaving}
                    className={editingTier ? "flex-1" : "w-full flex items-center gap-2"}
                  >
                    {isSaving ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Save className="h-4 w-4" />
                    )}
                    {isSaving 
                      ? (editingTier ? 'Updating...' : 'Creating...') 
                      : (editingTier ? 'Update Discount Tier' : 'Create Discount Tier')
                    }
                  </Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

export default ProductDiscounts;