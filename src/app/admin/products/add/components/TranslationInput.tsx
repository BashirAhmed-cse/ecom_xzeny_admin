// components/TranslationInput.tsx
"use client";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useState } from "react";
import { Globe, X, CheckCircle, AlertCircle, Edit, Plus, Languages } from "lucide-react";
import dynamic from "next/dynamic";

interface TranslationInputProps {
  languages: { language_id: number; code: string; name: string }[];
  translations: any;
  onTranslationChange: (langCode: string, field: string, value: string) => void;
  baseName: string;
  baseDescription: string;
}

// Dynamically import TiptapEditor
const TiptapEditor = dynamic(() => import("@/components/TiptapEditor"), {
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

export function TranslationInput({ 
  languages, 
  translations, 
  onTranslationChange, 
  baseName, 
  baseDescription 
}: TranslationInputProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState("input");
  const [selectedLanguage, setSelectedLanguage] = useState("");
  const [editingLanguage, setEditingLanguage] = useState<string | null>(null);

  // Filter out English since it's the default and already handled in main form
  const translationLanguages = languages.filter(lang => lang.code !== "en");

  // Calculate translation completion status (excluding English)
  const getTranslationStatus = () => {
    const totalLanguages = translationLanguages.length;
    const completedTranslations = translationLanguages.filter(lang => 
      translations?.[lang.code]?.name && translations?.[lang.code]?.description
    ).length;
    
    const partialTranslations = translationLanguages.filter(lang => 
      translations?.[lang.code]?.name || translations?.[lang.code]?.description
    ).length - completedTranslations;

    return {
      completed: completedTranslations,
      partial: partialTranslations,
      missing: totalLanguages - completedTranslations - partialTranslations,
      total: totalLanguages
    };
  };

  const status = getTranslationStatus();

  const handleEditLanguage = (langCode: string) => {
    setEditingLanguage(langCode);
    setSelectedLanguage(langCode);
    setActiveTab("input");
  };

  const handleSaveAndClose = () => {
    setEditingLanguage(null);
    setIsOpen(false);
  };

  // Auto-select first language if none selected
  if (selectedLanguage === "" && translationLanguages.length > 0) {
    setSelectedLanguage(translationLanguages[0].code);
  }

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" className="flex items-center gap-2">
          <Globe className="h-4 w-4" />
          Translations
          {status.completed > 0 && (
            <Badge variant="default" className="ml-1">
              {status.completed}/{status.total}
            </Badge>
          )}
        </Button>
      </DialogTrigger>
      
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Globe className="h-5 w-5" />
            Product Translations
            <Badge variant="outline" className="text-xs">
              English is default
            </Badge>
          </DialogTitle>
        </DialogHeader>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="input" className="flex items-center gap-2">
              <Edit className="h-4 w-4" />
              Edit Translation
            </TabsTrigger>
            <TabsTrigger value="languages" className="flex items-center gap-2">
              <Languages className="h-4 w-4" />
              Manage Languages ({translationLanguages.length})
            </TabsTrigger>
          </TabsList>

          {/* Tab 1: Input Translation */}
          <TabsContent value="input" className="space-y-6 mt-4">
            {translationLanguages.length > 0 ? (
              <>
                {/* Language Selection */}
                <div className="space-y-3">
                  <Label htmlFor="language-select" className="text-sm font-medium">
                    Select Language to Translate
                  </Label>
                  <Select value={selectedLanguage} onValueChange={setSelectedLanguage}>
                    <SelectTrigger>
                      <SelectValue placeholder="Choose a language" />
                    </SelectTrigger>
                    <SelectContent>
                      {translationLanguages.map(lang => {
                        const hasName = translations?.[lang.code]?.name;
                        const hasDescription = translations?.[lang.code]?.description;
                        const isComplete = hasName && hasDescription;
                        
                        return (
                          <SelectItem key={lang.code} value={lang.code}>
                            <div className="flex items-center justify-between w-full">
                              <span>{lang.name}</span>
                              <div className="flex items-center gap-2">
                                {isComplete ? (
                                  <Badge variant="default" className="text-xs">
                                    Complete
                                  </Badge>
                                ) : hasName || hasDescription ? (
                                  <Badge variant="secondary" className="text-xs">
                                    Partial
                                  </Badge>
                                ) : (
                                  <Badge variant="outline" className="text-xs">
                                    Empty
                                  </Badge>
                                )}
                              </div>
                            </div>
                          </SelectItem>
                        );
                      })}
                    </SelectContent>
                  </Select>
                </div>

                {/* Translation Form */}
                {selectedLanguage && (
                  <div className="space-y-6 p-4 border rounded-lg">
                    {/* Language Header */}
                    <div className="flex items-center justify-between">
                      <div>
                        <h3 className="font-semibold text-lg">
                          {translationLanguages.find(l => l.code === selectedLanguage)?.name} Translation
                        </h3>
                        <p className="text-sm text-muted-foreground">
                          Translate from English to {translationLanguages.find(l => l.code === selectedLanguage)?.name}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        {translations?.[selectedLanguage]?.name && translations?.[selectedLanguage]?.description ? (
                          <Badge variant="default" className="flex items-center gap-1">
                            <CheckCircle className="h-3 w-3" />
                            Complete
                          </Badge>
                        ) : translations?.[selectedLanguage]?.name || translations?.[selectedLanguage]?.description ? (
                          <Badge variant="secondary" className="flex items-center gap-1">
                            <AlertCircle className="h-3 w-3" />
                            Partial
                          </Badge>
                        ) : (
                          <Badge variant="outline">Not Started</Badge>
                        )}
                      </div>
                    </div>

                    {/* Name Input */}
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <Label htmlFor={`name-${selectedLanguage}`} className="text-sm font-medium">
                          Product Name in {translationLanguages.find(l => l.code === selectedLanguage)?.name}
                          <span className="text-xs text-muted-foreground ml-2">
                            (Required)
                          </span>
                        </Label>
                        {baseName && !translations?.[selectedLanguage]?.name && (
                          <Badge variant="outline" className="text-xs">
                            Needs translation
                          </Badge>
                        )}
                      </div>
                      <Input
                        id={`name-${selectedLanguage}`}
                        value={translations?.[selectedLanguage]?.name || ""}
                        onChange={(e) => onTranslationChange(selectedLanguage, "name", e.target.value)}
                        placeholder={`Translation of "${baseName}"`}
                        className={!translations?.[selectedLanguage]?.name ? "border-amber-200" : ""}
                      />
                      {baseName && !translations?.[selectedLanguage]?.name && (
                        <p className="text-xs text-amber-600 flex items-center gap-1">
                          <AlertCircle className="h-3 w-3" />
                          No translation provided. English name will be used.
                        </p>
                      )}
                    </div>

                    {/* Description Input */}
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <Label className="text-sm font-medium">
                          Description in {translationLanguages.find(l => l.code === selectedLanguage)?.name}
                          <span className="text-xs text-muted-foreground ml-2">
                            (Required)
                          </span>
                        </Label>
                        {baseDescription && !translations?.[selectedLanguage]?.description && (
                          <Badge variant="outline" className="text-xs max-w-[200px] truncate">
                            Needs translation
                          </Badge>
                        )}
                      </div>
                      
                      {/* Fixed TiptapEditor usage */}
                      <div className={!translations?.[selectedLanguage]?.description ? "border-amber-200 rounded-lg overflow-hidden" : ""}>
                        <TiptapEditor
                          value={translations?.[selectedLanguage]?.description || ""}
                          onChange={(value) => onTranslationChange(selectedLanguage, "description", value)}
                          placeholder={`Translation of "${baseDescription.substring(0, 100)}..."`}
                        />
                      </div>
                      
                      {baseDescription && !translations?.[selectedLanguage]?.description && (
                        <p className="text-xs text-amber-600 flex items-center gap-1">
                          <AlertCircle className="h-3 w-3" />
                          No translation provided. English description will be used.
                        </p>
                      )}
                    </div>

                    {/* Quick Actions */}
                    <div className="flex gap-2 pt-4 border-t">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          onTranslationChange(selectedLanguage, "name", baseName);
                          onTranslationChange(selectedLanguage, "description", baseDescription);
                        }}
                      >
                        Copy from English
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          onTranslationChange(selectedLanguage, "name", "");
                          onTranslationChange(selectedLanguage, "description", "");
                        }}
                      >
                        Clear Translation
                      </Button>
                    </div>
                  </div>
                )}
              </>
            ) : (
              <div className="text-center py-8 border rounded-lg">
                <Globe className="h-12 w-12 text-muted-foreground mx-auto mb-3" />
                <p className="text-muted-foreground">No translation languages available</p>
                <p className="text-sm text-muted-foreground mt-1">
                  Only English is configured for this store
                </p>
              </div>
            )}
          </TabsContent>

          {/* Tab 2: Languages Overview */}
          <TabsContent value="languages" className="space-y-6 mt-4">
            {translationLanguages.length > 0 ? (
              <>
                {/* Translation Summary */}
                <div className="grid grid-cols-3 gap-4 p-4 bg-muted/50 rounded-lg">
                  <div className="text-center">
                    <div className="flex items-center justify-center gap-1 text-green-600">
                      <CheckCircle className="h-4 w-4" />
                      <span className="text-2xl font-bold">{status.completed}</span>
                    </div>
                    <p className="text-sm text-muted-foreground">Complete</p>
                  </div>
                  <div className="text-center">
                    <div className="flex items-center justify-center gap-1 text-amber-600">
                      <AlertCircle className="h-4 w-4" />
                      <span className="text-2xl font-bold">{status.partial}</span>
                    </div>
                    <p className="text-sm text-muted-foreground">Partial</p>
                  </div>
                  <div className="text-center">
                    <div className="flex items-center justify-center gap-1 text-gray-400">
                      <X className="h-4 w-4" />
                      <span className="text-2xl font-bold">{status.missing}</span>
                    </div>
                    <p className="text-sm text-muted-foreground">Missing</p>
                  </div>
                </div>

                {/* Languages List */}
                <div className="space-y-3">
                  <Label className="text-sm font-medium">Translation Languages</Label>
                  <div className="grid gap-3">
                    {translationLanguages.map(lang => {
                      const hasName = translations?.[lang.code]?.name;
                      const hasDescription = translations?.[lang.code]?.description;
                      const isComplete = hasName && hasDescription;
                      const isPartial = hasName || hasDescription;

                      return (
                        <div
                          key={lang.code}
                          className="flex items-center justify-between p-4 border rounded-lg hover:bg-muted/50 transition-colors"
                        >
                          <div className="flex items-center gap-3">
                            <div className={`w-3 h-3 rounded-full ${
                              isComplete ? 'bg-green-500' : 
                              isPartial ? 'bg-amber-500' : 
                              'bg-gray-300'
                            }`} />
                            <div>
                              <div className="font-medium">{lang.name}</div>
                              <div className="text-sm text-muted-foreground">
                                {lang.code}
                              </div>
                            </div>
                          </div>
                          
                          <div className="flex items-center gap-3">
                            <div className="text-right">
                              {isComplete ? (
                                <Badge variant="default" className="text-xs">
                                  Complete
                                </Badge>
                              ) : isPartial ? (
                                <Badge variant="secondary" className="text-xs">
                                  Partial
                                </Badge>
                              ) : (
                                <Badge variant="outline" className="text-xs">
                                  Not Started
                                </Badge>
                              )}
                            </div>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleEditLanguage(lang.code)}
                            >
                              <Edit className="h-3 w-3 mr-1" />
                              Edit
                            </Button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Quick Actions */}
                <div className="flex gap-2 pt-4 border-t">
                  <Button
                    variant="outline"
                    onClick={() => {
                      // Auto-translate all empty languages
                      translationLanguages.forEach(lang => {
                        if (!translations?.[lang.code]?.name || !translations?.[lang.code]?.description) {
                          onTranslationChange(lang.code, "name", baseName);
                          onTranslationChange(lang.code, "description", baseDescription);
                        }
                      });
                    }}
                  >
                    <Plus className="h-4 w-4 mr-2" />
                    Fill All Empty
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => {
                      // Clear all translations
                      translationLanguages.forEach(lang => {
                        onTranslationChange(lang.code, "name", "");
                        onTranslationChange(lang.code, "description", "");
                      });
                    }}
                  >
                    <X className="h-4 w-4 mr-2" />
                    Clear All Translations
                  </Button>
                </div>
              </>
            ) : (
              <div className="text-center py-8 border rounded-lg">
                <Languages className="h-12 w-12 text-muted-foreground mx-auto mb-3" />
                <p className="text-muted-foreground">No translation languages configured</p>
                <p className="text-sm text-muted-foreground mt-1">
                  Only English is available for this store
                </p>
              </div>
            )}
          </TabsContent>
        </Tabs>

        {/* Footer Actions */}
        <div className="flex justify-between items-center pt-4 border-t">
          <div className="text-sm text-muted-foreground">
            {status.completed === status.total ? (
              <span className="text-green-600 flex items-center gap-1">
                <CheckCircle className="h-4 w-4" />
                All translations complete!
              </span>
            ) : status.total > 0 ? (
              `${status.completed} of ${status.total} languages fully translated`
            ) : (
              "Only English available"
            )}
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => setIsOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleSaveAndClose}>
              Save & Close
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}