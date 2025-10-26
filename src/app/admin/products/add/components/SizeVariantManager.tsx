// components/SizeVariantManager.tsx
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { X, Plus, Ruler, Globe, Languages } from "lucide-react";
import { useState } from "react";
import { toast } from "react-hot-toast";

interface Size {
  id: number;
  name: string;
  translations?: Record<string, { name: string }>;
}

interface SizeVariant {
  size_id: number | string;
  size_name: string;
  inventory: number;
  is_custom?: boolean;
  translations?: Record<string, { name: string }>;
}

interface Language {
  code: string;
  name: string;
}

interface SizeVariantManagerProps {
  sizes: Size[];
  variants: SizeVariant[];
  onVariantChange: (variants: SizeVariant[]) => void;
  onAddSize?: (size: { name: string; translations?: Record<string, { name: string }> }) => Promise<void>;
  addingSize?: boolean;
  API_URL?: string;
  languages?: Language[];
  enableTranslations?: boolean;
}

export default function SizeVariantManager({ 
  sizes, 
  variants, 
  onVariantChange,
  onAddSize,
  addingSize = false,
  API_URL,
  languages = [],
  enableTranslations = false
}: SizeVariantManagerProps) {
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isTranslateModalOpen, setIsTranslateModalOpen] = useState(false);
  const [translatingVariant, setTranslatingVariant] = useState<SizeVariant | null>(null);
  const [newSizeName, setNewSizeName] = useState("");
  const [sizeTranslations, setSizeTranslations] = useState<Record<string, string>>({});
  const [variantTranslations, setVariantTranslations] = useState<Record<string, string>>({});
  const [selectedLanguage, setSelectedLanguage] = useState<string>("");

  // Handle selecting existing size
  const handleSizeSelect = (size: Size) => {
    const existingVariant = variants.find(v => v.size_id === size.id);
    
    if (existingVariant) {
      // Remove size variant if already selected
      onVariantChange(variants.filter(v => v.size_id !== size.id));
    } else {
      // Add size variant with default values
      onVariantChange([
        ...variants,
        {
          size_id: size.id,
          size_name: size.name,
          inventory: 0,
          is_custom: false,
          translations: size.translations || {}
        }
      ]);
    }
  };

  // Handle translation change for new size
  const handleTranslationChange = (langCode: string, value: string) => {
    setSizeTranslations(prev => ({
      ...prev,
      [langCode]: value
    }));
  };

  // Handle translation change for existing variant
  const handleVariantTranslationChange = (langCode: string, value: string) => {
    setVariantTranslations(prev => ({
      ...prev,
      [langCode]: value
    }));
  };

  // Reset modal form
  const resetModalForm = () => {
    setNewSizeName("");
    setSizeTranslations({});
    setSelectedLanguage("");
  };

  // Open translate modal for a variant
  const openTranslateModal = (variant: SizeVariant) => {
    setTranslatingVariant(variant);
    
    // Pre-populate existing translations
    const existingTranslations: Record<string, string> = {};
    if (variant.translations) {
      Object.entries(variant.translations).forEach(([langCode, translation]) => {
        existingTranslations[langCode] = translation.name;
      });
    }
    setVariantTranslations(existingTranslations);
    setSelectedLanguage("");
    setIsTranslateModalOpen(true);
  };

  // Save translations for a variant
  const saveVariantTranslations = () => {
    if (!translatingVariant) return;

    const translations: Record<string, { name: string }> = {};
    Object.entries(variantTranslations).forEach(([langCode, name]) => {
      if (name.trim()) {
        translations[langCode] = { name: name.trim() };
      }
    });

    onVariantChange(
      variants.map(variant =>
        variant.size_id === translatingVariant.size_id 
          ? { ...variant, translations }
          : variant
      )
    );

    setIsTranslateModalOpen(false);
    setTranslatingVariant(null);
    setVariantTranslations({});
    setSelectedLanguage("");
  };

  // Handle adding custom size
  const handleAddCustomSize = async () => {
    const trimmedSize = newSizeName.trim();
    if (!trimmedSize) {
      toast.error("Please enter a size name.");
      return;
    }
    if (trimmedSize.length > 10) {
      toast.error("Size name must be 10 characters or less.");
      return;
    }

    try {
      const sizeData: { name: string; translations?: Record<string, { name: string }> } = {
        name: trimmedSize.toUpperCase()
      };

      // Add translations if enabled and provided
      if (enableTranslations && Object.keys(sizeTranslations).length > 0) {
        const translations: Record<string, { name: string }> = {};
        Object.entries(sizeTranslations).forEach(([langCode, name]) => {
          if (name.trim()) {
            translations[langCode] = { name: name.trim() };
          }
        });
        if (Object.keys(translations).length > 0) {
          sizeData.translations = translations;
        }
      }

      if (onAddSize) {
        // If onAddSize is provided, save to backend
        await onAddSize(sizeData);
      } else {
        // Otherwise create temporary custom size
        const tempId = `custom-size-${Date.now()}`;
        onVariantChange([
          ...variants,
          {
            size_id: tempId,
            size_name: trimmedSize.toUpperCase(),
            inventory: 0,
            is_custom: true,
            translations: sizeData.translations || {}
          }
        ]);
      }

      // Reset form and close modal
      resetModalForm();
      setIsAddModalOpen(false);
    } catch (error) {
      // Error handled by parent or toast
    }
  };

  // Remove size variant
  const handleSizeRemove = (sizeId: number | string) => {
    onVariantChange(variants.filter(v => v.size_id !== sizeId));
  };

  // Update variant field
  const updateVariant = (sizeId: number | string, field: keyof SizeVariant, value: any) => {
    onVariantChange(
      variants.map(variant =>
        variant.size_id === sizeId ? { ...variant, [field]: value } : variant
      )
    );
  };

  // Get display name for size (with translation fallback)
  const getSizeDisplayName = (size: Size | SizeVariant, langCode: string = "en") => {
    if (size.translations?.[langCode]?.name) {
      return size.translations[langCode].name;
    }
    return size.size_name || (size as Size).name;
  };

  // Get available languages for translation (excluding English)
  const availableLanguages = languages.filter(lang => lang.code !== 'en');

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Ruler className="w-5 h-5" />
          Size Variants
          {enableTranslations && languages.length > 0 && (
            <Badge variant="outline" className="ml-2">
              <Globe className="w-3 h-3 mr-1" />
              Multi-language
            </Badge>
          )}
        </CardTitle>
        <CardDescription>
          Click on available sizes to add them, then manage inventory and translations
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Available Sizes Section */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <Label className="text-base font-medium">Available Sizes ({sizes.length})</Label>
            <Dialog open={isAddModalOpen} onOpenChange={setIsAddModalOpen}>
              <DialogTrigger asChild>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="flex items-center gap-2"
                >
                  <Plus className="w-4 h-4" />
                  Add Custom Size
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-md">
                <DialogHeader>
                  <DialogTitle className="flex items-center gap-2">
                    <Ruler className="w-5 h-5" />
                    Add Custom Size
                  </DialogTitle>
                  <DialogDescription>
                    Create a custom size with inventory tracking{enableTranslations && " and translations"}
                  </DialogDescription>
                </DialogHeader>

                {/* Add Size Form in Modal */}
                <div className="space-y-4 py-4">
                  <div className="space-y-2">
                    <Label htmlFor="new-size-name" className="text-sm">
                      Size Name (English) *
                    </Label>
                    <Input
                      id="new-size-name"
                      placeholder="e.g., XL, 2XL, 38, 10.5"
                      value={newSizeName}
                      onChange={(e) => setNewSizeName(e.target.value)}
                      onKeyPress={(e) => e.key === 'Enter' && handleAddCustomSize()}
                    />
                    <p className="text-xs text-muted-foreground">
                      Maximum 10 characters. Will be converted to uppercase.
                    </p>
                  </div>

                  {/* Translations for New Size */}
                  {enableTranslations && availableLanguages.length > 0 && (
                    <div className="space-y-3 pt-3 border-t">
                      <Label className="text-sm font-medium flex items-center gap-2">
                        <Globe className="w-4 h-4" />
                        Size Translations
                      </Label>
                      
                      {/* Language Selector */}
                      <div className="space-y-2">
                        <Label htmlFor="translation-language" className="text-sm">
                          Select Language to Translate
                        </Label>
                        <Select value={selectedLanguage} onValueChange={setSelectedLanguage}>
                          <SelectTrigger>
                            <SelectValue placeholder="Choose a language..." />
                          </SelectTrigger>
                          <SelectContent>
                            {availableLanguages.map(lang => (
                              <SelectItem key={lang.code} value={lang.code}>
                                {lang.name} ({lang.code.toUpperCase()})
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>

                      {/* Translation Input Field (Only show when language is selected) */}
                      {selectedLanguage && (
                        <div className="space-y-2 p-3 border rounded-lg bg-muted/5">
                          <div className="flex items-center gap-2 mb-2">
                            <Badge variant="secondary" className="text-xs">
                              {selectedLanguage.toUpperCase()}
                            </Badge>
                            <span className="text-sm font-medium">
                              {availableLanguages.find(lang => lang.code === selectedLanguage)?.name}
                            </span>
                          </div>
                          
                          <Label htmlFor={`size-translation-${selectedLanguage}`} className="text-xs">
                            Size Name Translation
                            <span className="text-xs text-muted-foreground ml-2">
                              Optional
                            </span>
                          </Label>
                          <Input
                            id={`size-translation-${selectedLanguage}`}
                            placeholder={`Size name in ${availableLanguages.find(lang => lang.code === selectedLanguage)?.name}`}
                            value={sizeTranslations[selectedLanguage] || ''}
                            onChange={(e) => handleTranslationChange(selectedLanguage, e.target.value)}
                          />
                        </div>
                      )}

                      {/* Show message when no language selected */}
                      {!selectedLanguage && (
                        <div className="text-center py-4 text-muted-foreground text-sm">
                          Select a language above to add translations
                        </div>
                      )}
                    </div>
                  )}

                  <div className="flex gap-2 pt-2">
                    <Button
                      onClick={handleAddCustomSize}
                      disabled={addingSize || !newSizeName.trim()}
                      className="flex-1"
                    >
                      {addingSize ? (
                        <>
                          <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-current mr-2" />
                          Adding Size...
                        </>
                      ) : (
                        <>
                          <Plus className="h-4 w-4 mr-2" />
                          Add Size
                        </>
                      )}
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => {
                        resetModalForm();
                        setIsAddModalOpen(false);
                      }}
                    >
                      Cancel
                    </Button>
                  </div>
                </div>
              </DialogContent>
            </Dialog>
          </div>

          {/* Size Selection Grid */}
          <div className="flex flex-wrap gap-2">
            {sizes.map((size) => {
              const isSelected = variants.some(v => v.size_id === size.id);
              
              return (
                <button
                  key={size.id}
                  type="button"
                  onClick={() => handleSizeSelect(size)}
                  className={`px-4 py-3 rounded-lg border-2 font-medium transition-all min-w-[60px] group relative ${
                    isSelected
                      ? 'border-primary bg-primary text-primary-foreground'
                      : 'border-muted bg-background text-foreground hover:border-primary/50 hover:bg-primary/5'
                  }`}
                >
                  {size.name}
                  
                  {/* Translation indicator */}
                  {enableTranslations && size.translations && Object.keys(size.translations).length > 0 && (
                    <Badge 
                      variant="secondary" 
                      className="absolute -top-2 -right-2 w-5 h-5 p-0 text-xs flex items-center justify-center"
                    >
                      {Object.keys(size.translations).length}
                    </Badge>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Selected Size Variants */}
        {variants.length > 0 && (
          <div className="space-y-6">
            <div className="border-t pt-6">
              <div className="flex items-center justify-between mb-4">
                <h4 className="font-medium text-lg">
                  Size Inventory ({variants.length} sizes selected)
                </h4>
                <Badge variant="secondary">
                  Total: {variants.reduce((total, variant) => total + variant.inventory, 0)} items
                </Badge>
              </div>
              
              <div className="space-y-4">
                {variants.map((variant) => (
                  <div key={variant.size_id} className="p-4 border rounded-lg bg-muted/5">
                    {/* Size Header */}
                    <div className="flex items-center justify-between mb-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                          <span className="font-bold text-primary">
                            {getSizeDisplayName(variant)}
                          </span>
                        </div>
                        <div>
                          <h5 className="font-semibold text-lg">{getSizeDisplayName(variant)}</h5>
                          <div className="flex items-center gap-2 mt-1">
                            <Badge variant="secondary">
                              {variant.is_custom ? 'Custom Size' : 'Standard Size'}
                            </Badge>
                            {enableTranslations && variant.translations && Object.keys(variant.translations).length > 0 && (
                              <Badge variant="outline" className="text-xs flex items-center gap-1">
                                <Globe className="w-3 h-3" />
                                {Object.keys(variant.translations).length} translations
                              </Badge>
                            )}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {enableTranslations && (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => openTranslateModal(variant)}
                            className="flex items-center gap-2"
                          >
                            <Languages className="w-4 h-4" />
                            Translate
                          </Button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleSizeRemove(variant.size_id)}
                          className="text-destructive hover:bg-destructive/10 p-2 rounded-lg transition-colors"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    {/* Inventory Management */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor={`size-${variant.size_id}-inventory`} className="text-sm">
                          Inventory Quantity *
                        </Label>
                        <Input
                          id={`size-${variant.size_id}-inventory`}
                          type="number"
                          min="0"
                          value={variant.inventory}
                          onChange={(e) => updateVariant(variant.size_id, 'inventory', parseInt(e.target.value) || 0)}
                          placeholder="How many in stock?"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label className="text-sm">
                          Stock Status
                        </Label>
                        <div className={`px-3 py-2 rounded-lg text-sm font-medium ${
                          variant.inventory > 10 
                            ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300' 
                            : variant.inventory > 0 
                            ? 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300'
                            : 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300'
                        }`}>
                          {variant.inventory > 10 
                            ? 'In Stock' 
                            : variant.inventory > 0 
                            ? 'Low Stock'
                            : 'Out of Stock'
                          } ({variant.inventory})
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Empty State */}
        {variants.length === 0 && (
          <div className="text-center py-8 border-2 border-dashed rounded-lg">
            <Ruler className="w-12 h-12 text-muted-foreground mx-auto mb-3" />
            <p className="text-muted-foreground">No sizes selected</p>
            <p className="text-sm text-muted-foreground mt-1">
              Click on available sizes above to add them to inventory
            </p>
          </div>
        )}

        {/* Translate Modal */}
        <Dialog open={isTranslateModalOpen} onOpenChange={setIsTranslateModalOpen}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Languages className="w-5 h-5" />
                Translate Size
              </DialogTitle>
              <DialogDescription>
                Add translations for "{translatingVariant?.size_name}" in different languages
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 py-4">
              {/* Language Selector */}
              <div className="space-y-2">
                <Label htmlFor="variant-translation-language" className="text-sm">
                  Select Language to Translate
                </Label>
                <Select value={selectedLanguage} onValueChange={setSelectedLanguage}>
                  <SelectTrigger>
                    <SelectValue placeholder="Choose a language..." />
                  </SelectTrigger>
                  <SelectContent>
                    {availableLanguages.map(lang => (
                      <SelectItem key={lang.code} value={lang.code}>
                        {lang.name} ({lang.code.toUpperCase()})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Translation Input Field (Only show when language is selected) */}
              {selectedLanguage && (
                <div className="space-y-2 p-3 border rounded-lg bg-muted/5">
                  <div className="flex items-center gap-2 mb-2">
                    <Badge variant="secondary" className="text-xs">
                      {selectedLanguage.toUpperCase()}
                    </Badge>
                    <span className="text-sm font-medium">
                      {availableLanguages.find(lang => lang.code === selectedLanguage)?.name}
                    </span>
                  </div>
                  
                  <Label htmlFor={`variant-translation-${selectedLanguage}`} className="text-sm">
                    Size Name Translation
                    <span className="text-xs text-muted-foreground ml-2">
                      Optional
                    </span>
                  </Label>
                  <Input
                    id={`variant-translation-${selectedLanguage}`}
                    placeholder={`Size name in ${availableLanguages.find(lang => lang.code === selectedLanguage)?.name}`}
                    value={variantTranslations[selectedLanguage] || ''}
                    onChange={(e) => handleVariantTranslationChange(selectedLanguage, e.target.value)}
                  />
                </div>
              )}

              {/* Show message when no language selected */}
              {!selectedLanguage && (
                <div className="text-center py-4 text-muted-foreground text-sm">
                  Select a language above to add translations
                </div>
              )}

              <div className="flex gap-2 pt-4">
                <Button
                  onClick={saveVariantTranslations}
                  className="flex-1"
                >
                  <Languages className="h-4 w-4 mr-2" />
                  Save Translations
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setIsTranslateModalOpen(false);
                    setTranslatingVariant(null);
                    setVariantTranslations({});
                    setSelectedLanguage("");
                  }}
                >
                  Cancel
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </CardContent>
    </Card>
  );
}