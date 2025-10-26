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
import { Loader2, Save, Plus, Trash2, Eye, EyeOff, Calendar, Clock, Tag, Languages } from 'lucide-react';
import { toast } from 'sonner'; // or your preferred toast library

interface LanguageText {
  [key: string]: string; // languageCode: text
}

interface Announcement {
  id: string;
  texts: LanguageText; // Multi-language texts
  type: 'sale' | 'offer' | 'free' | 'exclusive' | 'info' | 'custom';
  backgroundColor: string;
  textColor: string;
  isActive: boolean;
  startDate?: string;
  endDate?: string;
  priority: number;
}

interface Language {
  language_id: number;
  code: string;
  name: string;
  is_active: boolean;
  is_default?: boolean;
  direction?: "ltr" | "rtl";
}

const TopHeader = () => {
  const [languages, setLanguages] = useState<Language[]>([]);
  const [currentLanguage, setCurrentLanguage] = useState('en');
  const [englishLanguage, setEnglishLanguage] = useState<Language | null>(null);
  const [otherLanguages, setOtherLanguages] = useState<Language[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const [announcements, setAnnouncements] = useState<Announcement[]>([
    {
      id: '1',
      texts: {
        en: 'OFFER ENDS SOON',
        ar: 'العرض ينتهي قريباً',
        fr: 'OFFRE SE TERMINE BIENTÔT',
        es: 'LA OFERTA TERMINA PRONTO'
      },
      type: 'offer',
      backgroundColor: '#ff4444',
      textColor: '#ffffff',
      isActive: true,
      priority: 1
    },
    {
      id: '2',
      texts: {
        en: 'FREE E-BOOK',
        ar: 'كتاب إلكتروني مجاني',
        fr: 'E-BOOK GRATUIT',
        es: 'E-BOOK GRATIS'
      },
      type: 'free',
      backgroundColor: '#4CAF50',
      textColor: '#ffffff',
      isActive: true,
      priority: 2
    }
  ]);

  const [newAnnouncement, setNewAnnouncement] = useState<Partial<Announcement>>({
    texts: { en: '' },
    type: 'info',
    backgroundColor: '#000000',
    textColor: '#ffffff',
    isActive: true,
    priority: 1
  });

  const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000';

  const rtlLanguages = ["ar", "he", "fa", "ur"];
  const getLanguageDirection = (code: string): "ltr" | "rtl" =>
    rtlLanguages.includes(code.toLowerCase()) ? "rtl" : "ltr";

  const fetchLanguages = async () => {
    setIsLoading(true);
    try {
      const res = await fetch(`${API_URL}/api/languages`);
      if (!res.ok) {
        throw new Error("Failed to fetch languages");
      }
      const data = await res.json();
      const langs = Array.isArray(data) ? data : data.languages || [];
      
      // Filter only active languages and add direction
      const activeLanguages = langs
        .filter((l: Language) => l.is_active)
        .map((l: Language) => ({ 
          ...l, 
          direction: getLanguageDirection(l.code) 
        }));
      
      setLanguages(activeLanguages);
      
      // Find English language (default)
      const englishLang = activeLanguages.find(l => l.code === 'en') || activeLanguages.find(l => l.is_default);
      setEnglishLanguage(englishLang || activeLanguages[0]);
      
      // Other languages (non-English)
      const otherLangs = activeLanguages.filter(l => l.code !== 'en' && !l.is_default);
      setOtherLanguages(otherLangs);
      
      // Set current language to English by default
      setCurrentLanguage(englishLang?.code || activeLanguages[0]?.code || 'en');
      
      // Initialize new announcement texts for all languages
      const initialTexts = activeLanguages.reduce((acc, lang) => {
        acc[lang.code] = '';
        return acc;
      }, {} as LanguageText);
      
      setNewAnnouncement(prev => ({
        ...prev,
        texts: initialTexts
      }));
      
    } catch (err: any) {
      console.error("Error fetching languages:", err);
      toast.error("Failed to load languages");
      // Set fallback languages
      const fallbackLangs = [
        { language_id: 1, code: 'en', name: 'English', is_active: true, is_default: true, direction: 'ltr' },
        { language_id: 2, code: 'ar', name: 'Arabic', is_active: true, is_default: false, direction: 'rtl' }
      ];
      setLanguages(fallbackLangs);
      setEnglishLanguage(fallbackLangs[0]);
      setOtherLanguages(fallbackLangs.slice(1));
      
      // Initialize new announcement texts for fallback languages
      const initialTexts = fallbackLangs.reduce((acc, lang) => {
        acc[lang.code] = '';
        return acc;
      }, {} as LanguageText);
      
      setNewAnnouncement(prev => ({
        ...prev,
        texts: initialTexts
      }));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchLanguages();
  }, []);

  const announcementTypes = [
    { value: 'sale', label: 'Sale', color: '#2196F3', icon: '🛍️' },
    { value: 'offer', label: 'Offer', color: '#ff4444', icon: '🎯' },
    { value: 'free', label: 'Free', color: '#4CAF50', icon: '🎁' },
    { value: 'exclusive', label: 'Exclusive', color: '#FF9800', icon: '⭐' },
    { value: 'info', label: 'Info', color: '#607D8B', icon: 'ℹ️' },
    { value: 'custom', label: 'Custom', color: '#9C27B0', icon: '✨' }
  ];

  const handleAddAnnouncement = () => {
    const defaultLanguage = languages.find(lang => lang.is_default)?.code || 'en';
    if (!newAnnouncement.texts?.[defaultLanguage]?.trim()) {
      const defaultLangName = languages.find(l => l.is_default)?.name || 'English';
      setMessage({ type: 'error', text: `Please enter announcement text in ${defaultLangName}` });
      return;
    }

    const announcement: Announcement = {
      id: Date.now().toString(),
      texts: { ...newAnnouncement.texts } || { en: '' },
      type: newAnnouncement.type || 'info',
      backgroundColor: newAnnouncement.backgroundColor || '#000000',
      textColor: newAnnouncement.textColor || '#ffffff',
      isActive: newAnnouncement.isActive !== false,
      priority: newAnnouncement.priority || 1
    };

    setAnnouncements(prev => [...prev, announcement]);
    
    // Reset form with empty texts for all languages
    const resetTexts = languages.reduce((acc, lang) => {
      acc[lang.code] = '';
      return acc;
    }, {} as LanguageText);
    
    setNewAnnouncement({
      texts: resetTexts,
      type: 'info',
      backgroundColor: '#000000',
      textColor: '#ffffff',
      isActive: true,
      priority: 1
    });
    setMessage({ type: 'success', text: 'Announcement added successfully!' });
  };

  const handleUpdateAnnouncement = (id: string, updates: Partial<Announcement>) => {
    setAnnouncements(prev => 
      prev.map(ann => ann.id === id ? { ...ann, ...updates } : ann)
    );
  };

  const handleUpdateAnnouncementText = (id: string, languageCode: string, text: string) => {
    setAnnouncements(prev => 
      prev.map(ann => 
        ann.id === id 
          ? { 
              ...ann, 
              texts: { ...ann.texts, [languageCode]: text } 
            } 
          : ann
      )
    );
  };

  const handleDeleteAnnouncement = (id: string) => {
    setAnnouncements(prev => prev.filter(ann => ann.id !== id));
    setMessage({ type: 'success', text: 'Announcement deleted successfully!' });
  };

  const handleMoveUp = (index: number) => {
    if (index === 0) return;
    const newAnnouncements = [...announcements];
    [newAnnouncements[index], newAnnouncements[index - 1]] = [newAnnouncements[index - 1], newAnnouncements[index]];
    setAnnouncements(newAnnouncements);
  };

  const handleMoveDown = (index: number) => {
    if (index === announcements.length - 1) return;
    const newAnnouncements = [...announcements];
    [newAnnouncements[index], newAnnouncements[index + 1]] = [newAnnouncements[index + 1], newAnnouncements[index]];
    setAnnouncements(newAnnouncements);
  };

  const handleSave = async () => {
    setIsSaving(true);
    setMessage(null);
    
    try {
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 1500));
      
      // Here you would typically send the announcements to your API
      await fetch(`${API_URL}/api/settings/createTopHeader`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ announcements })
      });
      
      setMessage({ type: 'success', text: 'Top header announcements saved successfully!' });
    } catch (error) {
      setMessage({ type: 'error', text: 'Failed to save announcements' });
    } finally {
      setIsSaving(false);
    }
  };

  const getTypeIcon = (type: string) => {
    return announcementTypes.find(t => t.value === type)?.icon || 'ℹ️';
  };

  const getTypeColor = (type: string) => {
    return announcementTypes.find(t => t.value === type)?.color || '#607D8B';
  };

  const handleNewAnnouncementTextChange = (languageCode: string, text: string) => {
    setNewAnnouncement(prev => ({
      ...prev,
      texts: { ...prev.texts, [languageCode]: text }
    }));
  };

  // Get default language for validation
  const defaultLanguage = languages.find(lang => lang.is_default)?.code || 'en';

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background p-6 flex items-center justify-center">
        <div className="flex items-center gap-2">
          <Loader2 className="h-6 w-6 animate-spin" />
          <span>Loading languages...</span>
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
              <h1 className="text-3xl font-bold text-foreground">Top Header Announcements</h1>
              <p className="text-muted-foreground">
                Manage promotional banners and announcements that appear at the top of your website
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
                      {language.name} {language.is_default && '★'}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>

        {/* Message Alert */}
        {message && (
          <div className={`p-4 rounded-lg border ${
            message.type === 'success' 
              ? 'bg-green-50 border-green-200 text-green-800 dark:bg-green-900/20 dark:border-green-800 dark:text-green-300'
              : 'bg-red-50 border-red-200 text-red-800 dark:bg-red-900/20 dark:border-red-800 dark:text-red-300'
          }`}>
            <div className="text-sm">{message.text}</div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Add New Announcement */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Plus className="h-5 w-5" />
                Add New Announcement
              </CardTitle>
              <CardDescription>
                Create a new promotional banner for your top header in multiple languages
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Multi-language Text Inputs */}
              {languages.length > 0 && (
                <Tabs defaultValue={languages[0]?.code} className="w-full">
                  <TabsList className="grid w-full grid-cols-4">
                    {languages.map(language => (
                      <TabsTrigger key={language.code} value={language.code}>
                        {language.name}
                        {language.is_default && ' ★'}
                      </TabsTrigger>
                    ))}
                  </TabsList>
                  {languages.map(language => (
                    <TabsContent key={language.code} value={language.code} className="space-y-4">
                      <div className="space-y-2">
                        <Label htmlFor={`text-${language.code}`}>
                          Announcement Text ({language.name})
                          {language.is_default && <span className="text-red-500 ml-1">*</span>}
                        </Label>
                        <Input
                          id={`text-${language.code}`}
                          value={newAnnouncement.texts?.[language.code] || ''}
                          onChange={(e) => handleNewAnnouncementTextChange(language.code, e.target.value)}
                          placeholder={`Enter text in ${language.name}...`}
                        />
                      </div>
                    </TabsContent>
                  ))}
                </Tabs>
              )}

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="announcementType">Type</Label>
                  <Select
                    value={newAnnouncement.type}
                    onValueChange={(value: Announcement['type']) => setNewAnnouncement(prev => ({ ...prev, type: value }))}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select type" />
                    </SelectTrigger>
                    <SelectContent>
                      {announcementTypes.map(type => (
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

                <div className="space-y-2">
                  <Label htmlFor="priority">Priority</Label>
                  <Input
                    id="priority"
                    type="number"
                    min="1"
                    max="10"
                    value={newAnnouncement.priority || 1}
                    onChange={(e) => setNewAnnouncement(prev => ({ ...prev, priority: parseInt(e.target.value) || 1 }))}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="backgroundColor">Background Color</Label>
                  <div className="flex gap-2">
                    <Input
                      id="backgroundColor"
                      type="color"
                      value={newAnnouncement.backgroundColor}
                      onChange={(e) => setNewAnnouncement(prev => ({ ...prev, backgroundColor: e.target.value }))}
                      className="w-12 p-1"
                    />
                    <Input
                      value={newAnnouncement.backgroundColor}
                      onChange={(e) => setNewAnnouncement(prev => ({ ...prev, backgroundColor: e.target.value }))}
                      placeholder="#000000"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="textColor">Text Color</Label>
                  <div className="flex gap-2">
                    <Input
                      id="textColor"
                      type="color"
                      value={newAnnouncement.textColor}
                      onChange={(e) => setNewAnnouncement(prev => ({ ...prev, textColor: e.target.value }))}
                      className="w-12 p-1"
                    />
                    <Input
                      value={newAnnouncement.textColor}
                      onChange={(e) => setNewAnnouncement(prev => ({ ...prev, textColor: e.target.value }))}
                      placeholder="#ffffff"
                    />
                  </div>
                </div>
              </div>

              <Button
                onClick={handleAddAnnouncement}
                className="w-full flex items-center gap-2"
                disabled={!newAnnouncement.texts?.[defaultLanguage]?.trim()}
              >
                <Plus className="h-4 w-4" />
                Add Announcement
              </Button>
            </CardContent>
          </Card>

          {/* Preview */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Eye className="h-5 w-5" />
                Live Preview ({languages.find(l => l.code === currentLanguage)?.name})
              </CardTitle>
              <CardDescription>
                How your top header will appear to visitors in selected language
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="border rounded-lg overflow-hidden bg-background">
                <div className="bg-muted p-4 border-b">
                  <h3 className="font-medium text-sm">Top Header Preview - {languages.find(l => l.code === currentLanguage)?.name}</h3>
                </div>
                <div className="p-4 space-y-2">
                  {announcements.filter(a => a.isActive).length === 0 ? (
                    <div className="text-center text-muted-foreground py-8">
                      <Tag className="h-8 w-8 mx-auto mb-2" />
                      <p>No active announcements</p>
                      <p className="text-sm">Add announcements to see preview</p>
                    </div>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      {announcements
                        .filter(a => a.isActive)
                        .sort((a, b) => a.priority - b.priority)
                        .map((announcement) => (
                          <div
                            key={announcement.id}
                            className="px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap"
                            style={{
                              backgroundColor: announcement.backgroundColor,
                              color: announcement.textColor
                            }}
                          >
                            {announcement.texts[currentLanguage] || announcement.texts.en || 'No text'}
                          </div>
                        ))
                      }
                    </div>
                  )}
                </div>
              </div>

              {/* Language Preview Tabs */}
              {languages.length > 0 && (
                <div className="mt-4">
                  <Label>Quick Preview All Languages</Label>
                  <div className="mt-2 space-y-2">
                    {languages.map(language => (
                      <div key={language.code} className="flex items-center gap-3 p-2 border rounded">
                        <span className="text-sm font-medium w-20">{language.name}:</span>
                        <div className="flex-1 flex flex-wrap gap-1">
                          {announcements
                            .filter(a => a.isActive)
                            .sort((a, b) => a.priority - b.priority)
                            .map((announcement) => (
                              <span
                                key={announcement.id}
                                className="px-2 py-1 rounded text-xs font-medium"
                                style={{
                                  backgroundColor: announcement.backgroundColor,
                                  color: announcement.textColor
                                }}
                              >
                                {announcement.texts[language.code] || announcement.texts.en || 'No text'}
                              </span>
                            ))
                          }
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Existing Announcements */}
        <Card>
          <CardHeader>
            <CardTitle>Manage Announcements</CardTitle>
            <CardDescription>
              Edit, reorder, or delete existing announcements. Switch between languages to edit texts.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {announcements.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <Tag className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>No announcements yet</p>
                  <p className="text-sm">Create your first announcement above</p>
                </div>
              ) : (
                announcements.map((announcement, index) => (
                  <div
                    key={announcement.id}
                    className="p-4 border rounded-lg bg-card space-y-4"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-4">
                        <div className="flex items-center gap-2">
                          <Button
                            variant="outline"
                            size="icon"
                            onClick={() => handleMoveUp(index)}
                            disabled={index === 0}
                            className="h-8 w-8"
                          >
                            ↑
                          </Button>
                          <Button
                            variant="outline"
                            size="icon"
                            onClick={() => handleMoveDown(index)}
                            disabled={index === announcements.length - 1}
                            className="h-8 w-8"
                          >
                            ↓
                          </Button>
                        </div>

                        <div className="flex items-center gap-4">
                          <div
                            className="px-3 py-1 rounded text-sm font-medium min-w-[120px] text-center"
                            style={{
                              backgroundColor: announcement.backgroundColor,
                              color: announcement.textColor
                            }}
                          >
                            {announcement.texts[currentLanguage] || announcement.texts.en || 'No text'}
                          </div>

                          <Badge variant="outline" className="flex items-center gap-1">
                            <span>{getTypeIcon(announcement.type)}</span>
                            {announcementTypes.find(t => t.value === announcement.type)?.label}
                          </Badge>

                          <div className="text-sm text-muted-foreground">
                            Priority: {announcement.priority}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <div className="flex items-center gap-2">
                          <Switch
                            checked={announcement.isActive}
                            onCheckedChange={(checked) => 
                              handleUpdateAnnouncement(announcement.id, { isActive: checked })
                            }
                          />
                          <span className="text-sm">
                            {announcement.isActive ? (
                              <span className="flex items-center gap-1 text-green-600">
                                <Eye className="h-4 w-4" />
                                Visible
                              </span>
                            ) : (
                              <span className="flex items-center gap-1 text-gray-500">
                                <EyeOff className="h-4 w-4" />
                                Hidden
                              </span>
                            )}
                          </span>
                        </div>

                        <Button
                          variant="outline"
                          size="icon"
                          onClick={() => handleDeleteAnnouncement(announcement.id)}
                          className="h-8 w-8 text-red-600 hover:text-red-700 hover:bg-red-50"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>

                    {/* Multi-language Text Editor for this announcement */}
                    {languages.length > 0 && (
                      <div className="border-t pt-4">
                        <Label className="text-sm font-medium mb-3 block">Edit Texts in All Languages:</Label>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          {languages.map(language => (
                            <div key={language.code} className="space-y-2">
                              <Label htmlFor={`edit-${announcement.id}-${language.code}`} className="text-xs">
                                {language.name} {language.is_default && '★'}
                              </Label>
                              <Input
                                id={`edit-${announcement.id}-${language.code}`}
                                value={announcement.texts[language.code] || ''}
                                onChange={(e) => handleUpdateAnnouncementText(announcement.id, language.code, e.target.value)}
                                placeholder={`Text in ${language.name}...`}
                                className="text-sm"
                              />
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>

        {/* Action Buttons */}
        <div className="flex justify-end gap-4 pt-6 border-t">
          <Button
            onClick={handleSave}
            disabled={isSaving}
            className="flex items-center gap-2"
          >
            {isSaving ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Saving...
              </>
            ) : (
              <>
                <Save className="h-4 w-4" />
                Save All Changes
              </>
            )}
          </Button>
        </div>
      </div>
    </div>
  );
};

export default TopHeader;