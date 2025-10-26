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
import { Loader2, Save, Plus, Trash2, Eye, EyeOff, Calendar, Clock, Tag, Languages, Link } from 'lucide-react';
import { toast } from 'sonner';

interface LanguageText {
  [key: string]: string; // languageCode: text
}

interface Announcement {
  id: number;
  texts: LanguageText; // Multi-language texts
  type: 'sale' | 'offer' | 'free' | 'exclusive' | 'info' | 'custom';
  backgroundColor: string;
  textColor: string;
  linkUrl?: string;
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

interface ApiAnnouncement {
  id: number;
  type: 'sale' | 'offer' | 'free' | 'exclusive' | 'info' | 'custom';
  background_color: string;
  text_color: string;
  link_url?: string;
  is_active: boolean;
  start_date?: string;
  end_date?: string;
  priority: number;
  translations?: Array<{
    language_id: number;
    text: string;
    language_code: string;
    language_name: string;
  }>;
  texts?: LanguageText;
}

const TopHeader = () => {
  const [languages, setLanguages] = useState<Language[]>([]);
  const [currentLanguage, setCurrentLanguage] = useState('en');
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);

  const [newAnnouncement, setNewAnnouncement] = useState<Partial<Announcement>>({
    texts: {},
    type: 'info',
    backgroundColor: '#000000',
    textColor: '#ffffff',
    linkUrl: '',
    isActive: true,
    priority: 1
  });

  const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000';

  const rtlLanguages = ["ar", "he", "fa", "ur"];
  const getLanguageDirection = (code: string): "ltr" | "rtl" =>
    rtlLanguages.includes(code.toLowerCase()) ? "rtl" : "ltr";

  // Fetch languages
  const fetchLanguages = async () => {
    setIsLoading(true);
    try {
      const res = await fetch(`${API_URL}/api/languages`);
      if (!res.ok) {
        throw new Error("Failed to fetch languages");
      }
      const data = await res.json();
      const langs = Array.isArray(data) ? data : data.languages || [];
      
      const activeLanguages = langs
        .filter((l: Language) => l.is_active)
        .map((l: Language) => ({ 
          ...l, 
          direction: getLanguageDirection(l.code) 
        }));
      
      setLanguages(activeLanguages);
      
      // Set English as default language
      const englishLang = activeLanguages.find(l => l.code === 'en');
      if (englishLang) {
        setCurrentLanguage('en');
      }
      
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
      // Set fallback languages with English as default
      const fallbackLangs = [
        { language_id: 1, code: 'en', name: 'English', is_active: true, direction: 'ltr' },
        { language_id: 2, code: 'ar', name: 'Arabic', is_active: true, direction: 'rtl' }
      ];
      setLanguages(fallbackLangs);
      setCurrentLanguage('en');
      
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

  // Fetch announcements from API
  const fetchAnnouncements = async () => {
    try {
      const res = await fetch(`${API_URL}/api/settings/top_header`);
      if (!res.ok) {
        throw new Error("Failed to fetch announcements");
      }
      const data = await res.json();
      
      if (data.success) {
        const transformedAnnouncements: Announcement[] = data.data.map((item: ApiAnnouncement) => ({
          id: item.id,
          texts: item.texts || (item.translations?.reduce((acc, trans) => {
            acc[trans.language_code] = trans.text;
            return acc;
          }, {} as LanguageText) || {}),
          type: item.type,
          backgroundColor: item.background_color,
          textColor: item.text_color,
          linkUrl: item.link_url,
          isActive: item.is_active,
          startDate: item.start_date,
          endDate: item.end_date,
          priority: item.priority
        }));
        
        setAnnouncements(transformedAnnouncements);
      }
    } catch (error) {
      console.error("Error fetching announcements:", error);
      toast.error("Failed to load announcements");
    }
  };

  useEffect(() => {
    fetchLanguages();
    fetchAnnouncements();
  }, []);

  const announcementTypes = [
    { value: 'sale', label: 'Sale', color: '#2196F3', icon: '🛍️' },
    { value: 'offer', label: 'Offer', color: '#ff4444', icon: '🎯' },
    { value: 'free', label: 'Free', color: '#4CAF50', icon: '🎁' },
    { value: 'exclusive', label: 'Exclusive', color: '#FF9800', icon: '⭐' },
    { value: 'info', label: 'Info', color: '#607D8B', icon: 'ℹ️' },
    { value: 'custom', label: 'Custom', color: '#9C27B0', icon: '✨' }
  ];

  // Get English language
  const englishLanguage = languages.find(lang => lang.code === 'en');
  const defaultLanguage = 'en'; // Always use English as default

  const handleAddAnnouncement = async () => {
    // Always validate English text
    if (!newAnnouncement.texts?.['en']?.trim()) {
      toast.error(`Please enter announcement text in English`);
      return;
    }

    try {
      setIsSaving(true);

      // Prepare translations for API - include all languages but English is required
      const translations = languages.map(lang => ({
        language_id: lang.language_id,
        text: newAnnouncement.texts?.[lang.code] || ''
      }));

      const payload = {
        type: newAnnouncement.type || 'info',
        background_color: newAnnouncement.backgroundColor || '#000000',
        text_color: newAnnouncement.textColor || '#ffffff',
        link_url: newAnnouncement.linkUrl || '',
        is_active: newAnnouncement.isActive !== false,
        priority: newAnnouncement.priority || 1,
        translations: translations
      };

      const response = await fetch(`${API_URL}/api/settings/top_header`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      const result = await response.json();

      if (result.success) {
        // Refresh announcements
        await fetchAnnouncements();
        
        // Reset form
        const resetTexts = languages.reduce((acc, lang) => {
          acc[lang.code] = '';
          return acc;
        }, {} as LanguageText);
        
        setNewAnnouncement({
          texts: resetTexts,
          type: 'info',
          backgroundColor: '#000000',
          textColor: '#ffffff',
          linkUrl: '',
          isActive: true,
          priority: 1
        });
        
        toast.success('Announcement added successfully!');
      } else {
        throw new Error(result.message || 'Failed to add announcement');
      }
    } catch (error: any) {
      console.error('Error adding announcement:', error);
      toast.error(error.message || 'Failed to add announcement');
    } finally {
      setIsSaving(false);
    }
  };

const handleUpdateAnnouncement = async (id: number, updates: Partial<Announcement>) => {
  try {
    // Find the announcement to update
    const announcement = announcements.find(a => a.id === id);
    if (!announcement) return;

    // Prepare translations for API - include ALL languages, even empty ones
    const translations = languages.map(lang => ({
      language_id: lang.language_id,
      text: updates.texts?.[lang.code] !== undefined 
        ? updates.texts[lang.code] 
        : announcement.texts[lang.code] || ''
    }));

    const payload = {
      type: updates.type !== undefined ? updates.type : announcement.type,
      background_color: updates.backgroundColor !== undefined ? updates.backgroundColor : announcement.backgroundColor,
      text_color: updates.textColor !== undefined ? updates.textColor : announcement.textColor,
      link_url: updates.linkUrl !== undefined ? updates.linkUrl : announcement.linkUrl,
      is_active: updates.isActive !== undefined ? updates.isActive : announcement.isActive,
      priority: updates.priority !== undefined ? updates.priority : announcement.priority,
      translations: translations
    };

    const response = await fetch(`${API_URL}/api/settings/top_header/${id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });

    const result = await response.json();

    if (result.success) {
      // Update local state
      setAnnouncements(prev => 
        prev.map(ann => ann.id === id ? { ...ann, ...updates } : ann)
      );
      toast.success('Announcement updated successfully!');
    } else {
      throw new Error(result.message || 'Failed to update announcement');
    }
  } catch (error: any) {
    console.error('Error updating announcement:', error);
    toast.error(error.message || 'Failed to update announcement');
  }
};

// Update the text change handler to save immediately
const handleUpdateAnnouncementText = (id: number, languageCode: string, text: string) => {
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
  
  // Save immediately to backend
  const announcement = announcements.find(a => a.id === id);
  if (announcement) {
    const updatedTexts = { ...announcement.texts, [languageCode]: text };
    handleUpdateAnnouncement(id, { texts: updatedTexts });
  }
};

  const handleDeleteAnnouncement = async (id: number) => {
    if (!confirm('Are you sure you want to delete this announcement?')) {
      return;
    }

    try {
      const response = await fetch(`${API_URL}/api/settings/top_header/${id}`, {
        method: 'DELETE',
      });

      const result = await response.json();

      if (result.success) {
        setAnnouncements(prev => prev.filter(ann => ann.id !== id));
        toast.success('Announcement deleted successfully!');
      } else {
        throw new Error(result.message || 'Failed to delete announcement');
      }
    } catch (error: any) {
      console.error('Error deleting announcement:', error);
      toast.error(error.message || 'Failed to delete announcement');
    }
  };

  const handleMoveUp = async (index: number) => {
    if (index === 0) return;
    
    const newAnnouncements = [...announcements];
    [newAnnouncements[index], newAnnouncements[index - 1]] = [newAnnouncements[index - 1], newAnnouncements[index]];
    
    // Update priorities
    const updatedAnnouncements = newAnnouncements.map((ann, idx) => ({
      ...ann,
      priority: idx + 1
    }));
    
    setAnnouncements(updatedAnnouncements);
    
    // Update all priorities in backend
    try {
      for (const ann of updatedAnnouncements) {
        await handleUpdateAnnouncement(ann.id, { priority: ann.priority });
      }
    } catch (error) {
      console.error('Error updating priorities:', error);
      toast.error('Failed to update announcement order');
    }
  };

  const handleMoveDown = async (index: number) => {
    if (index === announcements.length - 1) return;
    
    const newAnnouncements = [...announcements];
    [newAnnouncements[index], newAnnouncements[index + 1]] = [newAnnouncements[index + 1], newAnnouncements[index]];
    
    // Update priorities
    const updatedAnnouncements = newAnnouncements.map((ann, idx) => ({
      ...ann,
      priority: idx + 1
    }));
    
    setAnnouncements(updatedAnnouncements);
    
    // Update all priorities in backend
    try {
      for (const ann of updatedAnnouncements) {
        await handleUpdateAnnouncement(ann.id, { priority: ann.priority });
      }
    } catch (error) {
      console.error('Error updating priorities:', error);
      toast.error('Failed to update announcement order');
    }
  };

  const handleSaveAll = async () => {
    try {
      setIsSaving(true);
      
      // Since we're saving immediately on each update, this can just be a confirmation
      toast.success('All changes have been saved automatically!');
      
    } catch (error: any) {
      console.error('Error saving announcements:', error);
      toast.error(error.message || 'Failed to save announcements');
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

  if (isLoading && announcements.length === 0) {
    return (
      <div className="min-h-screen bg-background p-6 flex items-center justify-center">
        <div className="flex items-center gap-2">
          <Loader2 className="h-6 w-6 animate-spin" />
          <span>Loading...</span>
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
                      {language.name} {language.code === 'en' && '★'}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>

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
                <Tabs defaultValue="en" className="w-full">
                  <TabsList className="grid w-full grid-cols-4">
                    {languages.map(language => (
                      <TabsTrigger key={language.code} value={language.code}>
                        {language.name}
                        {language.code === 'en' && ' ★'}
                      </TabsTrigger>
                    ))}
                  </TabsList>
                  {languages.map(language => (
                    <TabsContent key={language.code} value={language.code} className="space-y-4">
                      <div className="space-y-2">
                        <Label htmlFor={`text-${language.code}`}>
                          Announcement Text ({language.name})
                          {language.code === 'en' && <span className="text-red-500 ml-1">*</span>}
                        </Label>
                        <Input
                          id={`text-${language.code}`}
                          value={newAnnouncement.texts?.[language.code] || ''}
                          onChange={(e) => handleNewAnnouncementTextChange(language.code, e.target.value)}
                          placeholder={`Enter text in ${language.name}...`}
                          className={language.code === 'en' ? 'border-red-200' : ''}
                        />
                        {language.code === 'en' && (
                          <p className="text-xs text-red-500">English text is required</p>
                        )}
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

              <div className="space-y-2">
                <Label htmlFor="linkUrl" className="flex items-center gap-2">
                  <Link className="h-4 w-4" />
                  Link URL (Optional)
                </Label>
                <Input
                  id="linkUrl"
                  value={newAnnouncement.linkUrl || ''}
                  onChange={(e) => setNewAnnouncement(prev => ({ ...prev, linkUrl: e.target.value }))}
                  placeholder="https://example.com/path"
                />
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
                disabled={!newAnnouncement.texts?.['en']?.trim() || isSaving}
              >
                {isSaving ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Plus className="h-4 w-4" />
                )}
                {isSaving ? 'Adding...' : 'Add Announcement'}
              </Button>
            </CardContent>
          </Card>

          {/* Preview */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Eye className="h-5 w-5" />
                Live Preview ({languages.find(l => l.code === currentLanguage)?.name || 'English'})
              </CardTitle>
              <CardDescription>
                How your top header will appear to visitors in selected language
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="border rounded-lg overflow-hidden bg-background">
                <div className="bg-muted p-4 border-b">
                  <h3 className="font-medium text-sm">Top Header Preview - {languages.find(l => l.code === currentLanguage)?.name || 'English'}</h3>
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
                            className="px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap hover:opacity-90 transition-opacity cursor-pointer"
                            style={{
                              backgroundColor: announcement.backgroundColor,
                              color: announcement.textColor
                            }}
                            onClick={() => announcement.linkUrl && window.open(announcement.linkUrl, '_blank')}
                          >
                            {announcement.texts[currentLanguage] || announcement.texts.en || 'No text'}
                            {announcement.linkUrl && ' 🔗'}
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
                        <span className="text-sm font-medium w-20">
                          {language.name} {language.code === 'en' && '★'}
                        </span>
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
              Edit, reorder, or delete existing announcements. English text is required.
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
                announcements
                  .sort((a, b) => a.priority - b.priority)
                  .map((announcement, index) => (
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
                            className="px-3 py-1 rounded text-sm font-medium min-w-[120px] text-center hover:opacity-90 transition-opacity cursor-pointer"
                            style={{
                              backgroundColor: announcement.backgroundColor,
                              color: announcement.textColor
                            }}
                            onClick={() => announcement.linkUrl && window.open(announcement.linkUrl, '_blank')}
                          >
                            {announcement.texts[currentLanguage] || announcement.texts.en || 'No text'}
                            {announcement.linkUrl && ' 🔗'}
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

                    {/* Link URL */}
                    <div className="space-y-2">
                      <Label htmlFor={`link-${announcement.id}`} className="text-xs flex items-center gap-2">
                        <Link className="h-3 w-3" />
                        Link URL
                      </Label>
                      <Input
                        id={`link-${announcement.id}`}
                        value={announcement.linkUrl || ''}
                        onChange={(e) => handleUpdateAnnouncement(announcement.id, { linkUrl: e.target.value })}
                        placeholder="https://example.com/path"
                        className="text-sm"
                      />
                    </div>

                    {/* Multi-language Text Editor for this announcement */}
                    {languages.length > 0 && (
                      <div className="border-t pt-4">
                        <Label className="text-sm font-medium mb-3 block">Edit Texts in All Languages:</Label>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          {languages.map(language => (
                            <div key={language.code} className="space-y-2">
                              <Label htmlFor={`edit-${announcement.id}-${language.code}`} className="text-xs">
                                {language.name} {language.code === 'en' && '★'}
                              </Label>
                              <Input
                                id={`edit-${announcement.id}-${language.code}`}
                                value={announcement.texts[language.code] || ''}
                                onChange={(e) => handleUpdateAnnouncementText(announcement.id, language.code, e.target.value)}
                                onBlur={() => handleUpdateAnnouncement(announcement.id, { 
                                  texts: { ...announcement.texts, [language.code]: announcement.texts[language.code] || '' }
                                })}
                                placeholder={`Text in ${language.name}...`}
                                className={`text-sm ${language.code === 'en' ? 'border-red-200' : ''}`}
                              />
                              {language.code === 'en' && !announcement.texts[language.code] && (
                                <p className="text-xs text-red-500">English text is required</p>
                              )}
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
            onClick={handleSaveAll}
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