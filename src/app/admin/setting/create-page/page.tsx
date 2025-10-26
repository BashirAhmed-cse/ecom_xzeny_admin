"use client";

import { useState, useEffect } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import dynamic from "next/dynamic";
import { Card, CardHeader, CardTitle, CardContent, CardFooter } from "@/components/ui/card";
import { Loader2, Languages, Search, X, RefreshCw, Edit, Trash2, Eye, Plus, Save } from "lucide-react";
import Swal from "sweetalert2";
import { toast } from "react-hot-toast";

// Dynamically import Tiptap editor (prevents SSR issues)
const TiptapEditor = dynamic(() => import("@/components/TiptapEditor"), {
  ssr: false,
  loading: () => (
    <div className="border rounded-lg min-h-[200px] p-4 bg-muted/30 animate-pulse" />
  ),
});

interface Language {
  language_id: number;
  code: string;
  name: string;
  is_active: boolean;
  is_default?: boolean;
  direction?: "ltr" | "rtl";
}

interface SEOData {
  meta_title: string;
  meta_description: string;
}

interface Page {
  id: number;
  slug: string;
  title: string;
  content: string;
  meta_title: string;
  meta_description: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  translations?: PageTranslation[];
}

interface PageTranslation {
  id: number;
  page_id: number;
  language_id: number;
  language_code: string;
  title: string;
  content: string;
}

const API_URL = process.env.NEXT_PUBLIC_API_URL;

export default function CreatePage() {
  const [slug, setSlug] = useState("");
  const [formattedSlug, setFormattedSlug] = useState("");
  const [englishTitle, setEnglishTitle] = useState("");
  const [englishContent, setEnglishContent] = useState("");
  
  // Other languages translations
  const [otherTitles, setOtherTitles] = useState<{[key: string]: string}>({});
  const [otherContents, setOtherContents] = useState<{[key: string]: string}>({});
  
  // SEO data - at main level (not in translations)
  const [seoData, setSeoData] = useState<SEOData>({ 
    meta_title: "", 
    meta_description: "" 
  });
  
  const [currentLanguage, setCurrentLanguage] = useState("en");
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [seoModalOpen, setSeoModalOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<"create" | "list">("create");
  
  // Available languages
  const [languages, setLanguages] = useState<Language[]>([]);
  const [englishLanguage, setEnglishLanguage] = useState<Language | null>(null);
  const [otherLanguages, setOtherLanguages] = useState<Language[]>([]);
  
  // Pages list
  const [pages, setPages] = useState<Page[]>([]);
  const [pagesLoading, setPagesLoading] = useState(false);

  // Edit state
  const [editingPage, setEditingPage] = useState<Page | null>(null);
  const [isEditing, setIsEditing] = useState(false);

  const rtlLanguages = ["ar", "he", "fa", "ur"];
  const getLanguageDirection = (code: string): "ltr" | "rtl" =>
    rtlLanguages.includes(code.toLowerCase()) ? "rtl" : "ltr";

  // Function to convert text to SEO-friendly slug
  const generateSlug = (text: string): string => {
    return text
      .toLowerCase()
      .trim()
      .replace(/[^\w\s-]/g, '') // Remove special characters
      .replace(/[\s_-]+/g, '-') // Replace spaces and underscores with hyphens
      .replace(/^-+|-+$/g, ''); // Remove leading/trailing hyphens
  };

  // Auto-generate slug from English title only when empty and not editing
  useEffect(() => {
    if (englishTitle && !slug && !isEditing) {
      const generatedSlug = generateSlug(englishTitle);
      setSlug(generatedSlug);
      setFormattedSlug(generatedSlug);
    }
  }, [englishTitle, isEditing]);

  // Format slug when it changes
  useEffect(() => {
    if (slug) {
      const formatted = generateSlug(slug);
      setFormattedSlug(formatted);
    } else {
      setFormattedSlug("");
    }
  }, [slug]);

  // Auto-generate meta title from English title if empty and not editing
  useEffect(() => {
    if (englishTitle && !seoData.meta_title && !isEditing) {
      setSeoData(prev => ({
        ...prev,
        meta_title: englishTitle
      }));
    }
  }, [englishTitle, seoData.meta_title, isEditing]);

  // Auto-generate meta description from English content if empty and not editing
  useEffect(() => {
    if (englishContent && !seoData.meta_description && !isEditing) {
      const plainText = englishContent.replace(/<[^>]*>/g, '').substring(0, 150);
      if (plainText.length > 0) {
        setSeoData(prev => ({
          ...prev,
          meta_description: plainText + (plainText.length === 150 ? '...' : '')
        }));
      }
    }
  }, [englishContent, seoData.meta_description, isEditing]);

  const fetchLanguages = async () => {
    setLoading(true);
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
    } finally {
      setLoading(false);
    }
  };

  const fetchPages = async () => {
    setPagesLoading(true);
    try {
      const res = await fetch(`${API_URL}/api/settings/pages`);
      if (!res.ok) {
        throw new Error("Failed to fetch pages");
      }
      const data = await res.json();
      setPages(Array.isArray(data) ? data : data.pages || []);
    } catch (err: any) {
      console.error("Error fetching pages:", err);
      toast.error("Failed to load pages");
      setPages([]);
    } finally {
      setPagesLoading(false);
    }
  };

  useEffect(() => {
    fetchLanguages();
    if (activeTab === "list") {
      fetchPages();
    }
  }, [activeTab]);

  // Reset form function
  const resetForm = () => {
    setSlug("");
    setFormattedSlug("");
    setEnglishTitle("");
    setEnglishContent("");
    setSeoData({ meta_title: "", meta_description: "" });
    setOtherTitles({});
    setOtherContents({});
    setEditingPage(null);
    setIsEditing(false);
  };

  // Edit page function
  const editPage = async (page: Page) => {
    try {
      // Fetch the complete page data with translations
      const res = await fetch(`${API_URL}/api/settings/page/${page.slug}`);
      if (!res.ok) {
        throw new Error("Failed to fetch page details");
      }
      const pageData = await res.json();
      
      // Set editing state
      setEditingPage(pageData);
      setIsEditing(true);
      
      // Populate main fields
      setSlug(pageData.slug);
      setFormattedSlug(pageData.slug);
      setEnglishTitle(pageData.title);
      setEnglishContent(pageData.content);
      setSeoData({
        meta_title: pageData.meta_title || "",
        meta_description: pageData.meta_description || ""
      });
      
      // Populate translations
      if (pageData.translations && pageData.translations.length > 0) {
        const titles: {[key: string]: string} = {};
        const contents: {[key: string]: string} = {};
        
        pageData.translations.forEach((trans: PageTranslation) => {
          titles[trans.language_code] = trans.title || "";
          contents[trans.language_code] = trans.content || "";
        });
        
        setOtherTitles(titles);
        setOtherContents(contents);
      } else {
        setOtherTitles({});
        setOtherContents({});
      }
      
      // Switch to create tab
      setActiveTab("create");
      toast.success("Page loaded for editing");
      
    } catch (err: any) {
      console.error("Error loading page for editing:", err);
      toast.error("Failed to load page for editing");
    }
  };

  const handleOtherTitleChange = (languageCode: string, value: string) => {
    setOtherTitles(prev => ({
      ...prev,
      [languageCode]: value
    }));
  };

  const handleOtherContentChange = (languageCode: string, value: string) => {
    setOtherContents(prev => ({
      ...prev,
      [languageCode]: value
    }));
  };

  const handleSeoDataChange = (field: keyof SEOData, value: string) => {
    setSeoData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleSlugChange = (value: string) => {
    // Allow manual input without auto-formatting
    setSlug(value);
  };

  const formatSlug = () => {
    if (slug) {
      const formatted = generateSlug(slug);
      setSlug(formatted);
      setFormattedSlug(formatted);
      toast.success("Slug formatted successfully");
    }
  };

  const generateSlugFromTitle = () => {
    if (englishTitle) {
      const generatedSlug = generateSlug(englishTitle);
      setSlug(generatedSlug);
      setFormattedSlug(generatedSlug);
      toast.success("Slug generated from title");
    } else {
      toast.error("Please enter an English title first");
    }
  };

  const apiRequest = async (url: string, method: string, body?: any, successMessage?: string) => {
    try {
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: body ? JSON.stringify(body) : undefined,
      });
      
      console.log('API Response status:', res.status);
      
      if (!res.ok) {
        let errorMessage = `HTTP error! status: ${res.status}`;
        try {
          const errorData = await res.json();
          errorMessage = errorData.error || errorData.message || errorMessage;
        } catch (e) {
          // If response is not JSON, get text instead
          const text = await res.text();
          errorMessage = text || errorMessage;
        }
        throw new Error(errorMessage);
      }
      
      // Try to parse response as JSON
      let data;
      const contentType = res.headers.get('content-type');
      if (contentType && contentType.includes('application/json')) {
        data = await res.json();
      } else {
        data = await res.text();
      }
      
      if (successMessage) toast.success(successMessage);
      return data;
      
    } catch (err: any) {
      console.error('API Request Error:', err);
      toast.error(err.message || "An error occurred.");
      throw err;
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Use the formatted slug for submission
    const finalSlug = formattedSlug || generateSlug(slug);
    
    // Validate required fields for English
    if (!finalSlug || !englishTitle || !englishContent) {
      Swal.fire("Error", "Please fill in all required fields in English", "error");
      return;
    }

    try {
      setSaving(true);
      
      // Prepare data for API - SEO data at main level, not in translations
      const pageData = {
       pageId: editingPage?.id || undefined, // Send pageId when editing
        slug: finalSlug,
        title: englishTitle,
        content: englishContent,
        meta_title: seoData.meta_title || "",
        meta_description: seoData.meta_description || "",
        translations: otherLanguages.map(lang => ({
          language_id: lang.language_id,
          language_code: lang.code,
          title: otherTitles[lang.code] || '',
          content: otherContents[lang.code] || ''
        })).filter(trans => trans.title.trim() || trans.content.trim())
      };

      console.log('Sending page data to /api/settings/page:', pageData);

      const res = await apiRequest(
        `${API_URL}/api/settings/page/${encodeURIComponent(finalSlug)}`, 
        "POST", 
        pageData,
        isEditing ? "Page updated successfully!" : "Page created successfully!"
      );
      
      console.log('API Response:', res);
      
      Swal.fire("Success", isEditing ? "Page updated successfully!" : "Page created successfully!", "success");
      
      // Reset form
      resetForm();
      
      // Refresh pages list
      if (activeTab === "list") {
        fetchPages();
      }
      
    } catch (err: any) {
      console.error("Error creating/updating page:", err);
      Swal.fire("Error", err.message || "Something went wrong", "error");
    } finally {
      setSaving(false);
    }
  };

  const deletePage = async (pageId: number, pageTitle: string) => {
    const result = await Swal.fire({
      title: 'Delete Page?',
      text: `Are you sure you want to delete "${pageTitle}"?`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Yes, delete it!',
      cancelButtonText: 'Cancel'
    });

    if (result.isConfirmed) {
      try {
        const res = await fetch(`${API_URL}/api/settings/page/${pageId}`, {
          method: 'DELETE',
        });

        if (!res.ok) {
          throw new Error('Failed to delete page');
        }

        toast.success('Page deleted successfully');
        fetchPages(); // Refresh the list
        
        // If we're editing this page, reset the form
        if (editingPage && editingPage.id === pageId) {
          resetForm();
        }
      } catch (err: any) {
        console.error('Error deleting page:', err);
        toast.error(err.message || 'Failed to delete page');
      }
    }
  };

  const togglePageStatus = async (pageId: number, currentStatus: boolean, pageTitle: string) => {
    try {
      const res = await fetch(`${API_URL}/api/settings/page/${pageId}/status`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ is_active: !currentStatus })
      });

      if (!res.ok) {
        throw new Error('Failed to update page status');
      }

      toast.success(`Page ${!currentStatus ? 'activated' : 'deactivated'} successfully`);
      fetchPages(); // Refresh the list
    } catch (err: any) {
      console.error('Error updating page status:', err);
      toast.error(err.message || 'Failed to update page status');
    }
  };

  const getLanguageBadgeColor = (languageCode: string) => {
    return languageCode === 'en' ? 
      "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300" : 
      "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300";
  };

  if (loading) {
    return (
      <div className="w-full flex items-center justify-center py-12">
        <div className="text-center space-y-4">
          <Loader2 className="h-8 w-8 animate-spin text-primary mx-auto" />
          <p className="text-muted-foreground">Loading languages...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full space-y-6">
      {/* Tabs for Create/List */}
      <Card>
        <CardHeader>
          <Tabs value={activeTab} onValueChange={(value) => {
            setActiveTab(value as "create" | "list");
            if (value === "create" && !isEditing) {
              resetForm();
            }
          }}>
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="create" className="flex items-center gap-2">
                {isEditing ? <Save className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
                {isEditing ? `Editing: ${editingPage?.title}` : "Create New Page"}
              </TabsTrigger>
              <TabsTrigger value="list" className="flex items-center gap-2">
                <Eye className="h-4 w-4" />
                View All Pages
              </TabsTrigger>
            </TabsList>
          </Tabs>
        </CardHeader>
      </Card>

      {/* Create/Edit Page Form */}
      {activeTab === "create" && (
        <Card className="w-full bg-card border-border">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="text-xl font-semibold">
                {isEditing ? `Edit Page: ${editingPage?.title}` : "Create Multi-language Page"}
              </CardTitle>
              <div className="flex items-center gap-2">
                {isEditing && (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={resetForm}
                    className="flex items-center gap-2"
                  >
                    <Plus className="h-4 w-4" />
                    New Page
                  </Button>
                )}
                <Languages className="h-5 w-5 text-muted-foreground" />
                <Select value={currentLanguage} onValueChange={setCurrentLanguage}>
                  <SelectTrigger className="w-40">
                    <SelectValue placeholder="Language" />
                  </SelectTrigger>
                  <SelectContent>
                    {/* English as first option */}
                    {englishLanguage && (
                      <SelectItem value={englishLanguage.code}>
                        <div className="flex items-center gap-2">
                          <span>{englishLanguage.name}</span>
                          <span className="text-xs text-green-600">(Default)</span>
                        </div>
                      </SelectItem>
                    )}
                    {/* Other languages */}
                    {otherLanguages.map(language => (
                      <SelectItem key={language.code} value={language.code}>
                        <div className="flex items-center gap-2">
                          <span>{language.name}</span>
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardHeader>

          <form onSubmit={handleSubmit}>
            <CardContent className="space-y-6">
              {/* Slug (Shared across all languages) */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label htmlFor="slug">Slug (URL path) *</Label>
                  <div className="flex gap-2">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={generateSlugFromTitle}
                      disabled={!englishTitle || isEditing}
                      className="h-6 text-xs"
                    >
                      <RefreshCw className="h-3 w-3 mr-1" />
                      From title
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={formatSlug}
                      disabled={!slug}
                      className="h-6 text-xs"
                    >
                      Format
                    </Button>
                  </div>
                </div>
                <Input
                  id="slug"
                  placeholder="e.g. about us, privacy policy (spaces allowed)"
                  value={slug}
                  onChange={(e) => handleSlugChange(e.target.value)}
                  // disabled={isEditing} // Disable slug editing when in edit mode
                />
                <div className="flex justify-between text-xs text-muted-foreground">
                  <span>This will be used in the URL and is shared across all language versions</span>
                  <span className={`${slug.length > 50 ? 'text-amber-600' : ''}`}>
                    {slug.length}/50
                  </span>
                </div>
                
                {/* Formatted Slug Preview */}
                {slug && formattedSlug && slug !== formattedSlug && (
                  <div className="text-xs text-blue-600 bg-blue-50 p-2 rounded border">
                    <strong>Formatted URL:</strong> {typeof window !== 'undefined' ? window.location.origin : 'https://yoursite.com'}/{formattedSlug}
                  </div>
                )}
                
                {slug && (!formattedSlug || slug === formattedSlug) && (
                  <div className="text-xs text-green-600">
                    <strong>Final URL:</strong> {typeof window !== 'undefined' ? window.location.origin : 'https://yoursite.com'}/{formattedSlug || slug}
                  </div>
                )}
                
                {/* {isEditing && (
                  <div className="text-xs text-amber-600">
                    <strong>Note:</strong> Slug cannot be changed when editing a page
                  </div>
                )} */}
              </div>

              {/* Multi-language Content Tabs */}
              <Tabs value={currentLanguage} onValueChange={setCurrentLanguage} className="w-full">
                <TabsList className="grid w-full grid-cols-2 md:grid-cols-4">
                  {/* English Tab */}
                  {englishLanguage && (
                    <TabsTrigger value={englishLanguage.code} className="relative">
                      {englishLanguage.name}
                      <span className="absolute -top-1 -right-1 text-xs">★</span>
                    </TabsTrigger>
                  )}
                  {/* Other Language Tabs */}
                  {otherLanguages.map(language => (
                    <TabsTrigger key={language.code} value={language.code}>
                      {language.name}
                    </TabsTrigger>
                  ))}
                </TabsList>

                {/* English Content */}
                {englishLanguage && (
                  <TabsContent value={englishLanguage.code} className="space-y-4 mt-4">
                    <div className="space-y-2">
                      <div className="flex items-center gap-2">
                        <Label htmlFor="english-title">
                          Page Title <span className="text-red-500">*</span>
                        </Label>
                        <span className={`px-2 py-1 text-xs rounded-full ${getLanguageBadgeColor(englishLanguage.code)}`}>
                          {englishLanguage.name} (Default)
                        </span>
                      </div>
                      <Input
                        id="english-title"
                        placeholder="Enter page title in English"
                        value={englishTitle}
                        onChange={(e) => setEnglishTitle(e.target.value)}
                      />
                    </div>

                    <div className="space-y-2">
                      <div className="flex items-center gap-2">
                        <Label>
                          Page Content <span className="text-red-500">*</span>
                        </Label>
                        <span className={`px-2 py-1 text-xs rounded-full ${getLanguageBadgeColor(englishLanguage.code)}`}>
                          {englishLanguage.name} (Default)
                        </span>
                      </div>
                      <div className="min-h-[300px] border rounded-md bg-background">
                        <TiptapEditor 
                          content={englishContent} 
                          onChange={setEnglishContent}
                        />
                      </div>
                    </div>

                    <div className="text-sm text-muted-foreground">
                      {englishContent ? (
                        <>
                          <span className="font-medium">
                            {englishContent.replace(/<[^>]*>/g, '').length}
                          </span> characters •{" "}
                          <span className="font-medium">
                            {englishContent.replace(/<[^>]*>/g, '').trim().split(/\s+/).filter(word => word.length > 0).length}
                          </span> words
                        </>
                      ) : (
                        "Start writing your content..."
                      )}
                    </div>
                  </TabsContent>
                )}

                {/* Other Languages Content */}
                {otherLanguages.map(language => (
                  <TabsContent 
                    key={language.code} 
                    value={language.code} 
                    className="space-y-4 mt-4"
                    dir={language.direction}
                  >
                    <div className="space-y-2">
                      <div className="flex items-center gap-2">
                        <Label htmlFor={`title-${language.code}`}>
                          Page Title (Optional)
                        </Label>
                        <span className={`px-2 py-1 text-xs rounded-full ${getLanguageBadgeColor(language.code)}`}>
                          {language.name}
                        </span>
                      </div>
                      <Input
                        id={`title-${language.code}`}
                        placeholder={`Enter page title in ${language.name} (optional)`}
                        value={otherTitles[language.code] || ''}
                        onChange={(e) => handleOtherTitleChange(language.code, e.target.value)}
                        dir={language.direction}
                      />
                    </div>

                    <div className="space-y-2">
                      <div className="flex items-center gap-2">
                        <Label>
                          Page Content (Optional)
                        </Label>
                        <span className={`px-2 py-1 text-xs rounded-full ${getLanguageBadgeColor(language.code)}`}>
                          {language.name}
                        </span>
                      </div>
                      <div className="min-h-[300px] border rounded-md bg-background">
                        <TiptapEditor 
                          content={otherContents[language.code] || ''} 
                          onChange={(content) => handleOtherContentChange(language.code, content)}
                        />
                      </div>
                    </div>

                    <div className="text-sm text-muted-foreground" dir="ltr">
                      {otherContents[language.code] ? (
                        <>
                          <span className="font-medium">
                            {otherContents[language.code].replace(/<[^>]*>/g, '').length}
                          </span> characters •{" "}
                          <span className="font-medium">
                            {otherContents[language.code].replace(/<[^>]*>/g, '').trim().split(/\s+/).filter(word => word.length > 0).length}
                          </span> words
                        </>
                      ) : (
                        "Add translation content (optional)"
                      )}
                    </div>
                  </TabsContent>
                ))}
              </Tabs>

              {/* SEO Button */}
              <div className="flex justify-end">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setSeoModalOpen(true)}
                  className="flex items-center gap-2"
                >
                  <Search className="h-4 w-4" />
                  Configure SEO Settings
                </Button>
              </div>

              {/* Quick Language Status */}
              <div className="border rounded-lg p-4 bg-muted/30">
                <h3 className="font-medium text-sm mb-3">Translation Status</h3>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  {/* English Status */}
                  {englishLanguage && (
                    <div className="flex items-center gap-2 text-sm">
                      <div className={`w-3 h-3 rounded-full ${
                        englishTitle && englishContent ? 'bg-green-500' : 'bg-red-500'
                      }`} />
                      <span className="font-medium">
                        {englishLanguage.name} ★
                      </span>
                      <span className="text-xs text-muted-foreground ml-auto">
                        {englishTitle && englishContent ? 'Complete' : 'Required'}
                      </span>
                    </div>
                  )}
                  {/* Other Languages Status */}
                  {otherLanguages.map(language => {
                    const hasTitle = !!otherTitles[language.code]?.trim();
                    const hasContent = !!otherContents[language.code]?.trim();
                    const isComplete = hasTitle && hasContent;
                    
                    return (
                      <div key={language.code} className="flex items-center gap-2 text-sm">
                        <div className={`w-3 h-3 rounded-full ${
                          isComplete ? 'bg-green-500' : 
                          hasTitle || hasContent ? 'bg-yellow-500' : 'bg-gray-300'
                        }`} />
                        <span>{language.name}</span>
                        <span className="text-xs text-muted-foreground ml-auto">
                          {isComplete ? 'Complete' : hasTitle || hasContent ? 'Partial' : 'Empty'}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </CardContent>

            <CardFooter className="flex justify-between items-center">
              <div className="text-sm text-muted-foreground">
                * Required fields must be filled in English (default language)
              </div>
              <div className="flex items-center gap-2 ml-auto">
                {isEditing && (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={resetForm}
                  >
                    Cancel Edit
                  </Button>
                )}
                <Button type="submit" disabled={saving || loading}>
                  {saving ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      {isEditing ? "Updating Page..." : "Creating Page..."}
                    </>
                  ) : (
                    <>
                      {isEditing ? <Save className="w-4 h-4 mr-2" /> : <Plus className="w-4 h-4 mr-2" />}
                      {isEditing ? "Update Page" : "Create Page"}
                    </>
                  )}
                </Button>
              </div>
            </CardFooter>
          </form>
        </Card>
      )}

      {/* Pages List */}
      {activeTab === "list" && (
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="text-xl font-semibold">All Pages</CardTitle>
              <Button onClick={fetchPages} variant="outline" size="sm" disabled={pagesLoading}>
                <RefreshCw className={`h-4 w-4 mr-2 ${pagesLoading ? 'animate-spin' : ''}`} />
                Refresh
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {pagesLoading ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
              </div>
            ) : pages.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <p>No pages found.</p>
                <Button 
                  onClick={() => setActiveTab("create")} 
                  variant="outline" 
                  className="mt-4"
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Create Your First Page
                </Button>
              </div>
            ) : (
              <div className="space-y-4">
                {pages.map((page) => (
                  <div key={page.id} className="border rounded-lg p-4 hover:bg-muted/50 transition-colors">
                    <div className="flex items-center justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-2">
                          <h3 className="font-semibold text-lg">{page.title}</h3>
                          <span className={`px-2 py-1 text-xs rounded-full ${
                            page.is_active 
                              ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300'
                              : 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300'
                          }`}>
                            {page.is_active ? 'Active' : 'Inactive'}
                          </span>
                        </div>
                        <div className="space-y-1 text-sm text-muted-foreground">
                          <p><strong>Slug:</strong> /{page.slug}</p>
                          <p><strong>Meta Title:</strong> {page.meta_title || 'Not set'}</p>
                          <p><strong>Meta Description:</strong> {page.meta_description ? `${page.meta_description.substring(0, 100)}...` : 'Not set'}</p>
                          <p><strong>Last Updated:</strong> {new Date(page.updated_at).toLocaleDateString()}</p>
                          {page.translations && page.translations.length > 0 && (
                            <p><strong>Translations:</strong> {page.translations.length} language(s)</p>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-2 ml-4">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => togglePageStatus(page.id, page.is_active, page.title)}
                        >
                          {page.is_active ? 'Deactivate' : 'Activate'}
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => editPage(page)}
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="destructive"
                          size="sm"
                          onClick={() => deletePage(page.id, page.title)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* SEO Modal */}
      {seoModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-900 rounded-lg w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-6 border-b">
              <h2 className="text-xl font-semibold">SEO Settings</h2>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setSeoModalOpen(false)}
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
            
            <div className="p-6 space-y-6">
              <div className="space-y-4">
                <div className="flex items-center gap-2 mb-4">
                  <Search className="h-5 w-5 text-muted-foreground" />
                  <h3 className="font-medium">Global SEO Settings</h3>
                  <span className="px-2 py-1 text-xs rounded-full bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-300">
                    Applies to all languages
                  </span>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="meta-title">Meta Title</Label>
                  <Input
                    id="meta-title"
                    placeholder="Enter meta title for search engines (recommended: 50-60 characters)"
                    value={seoData.meta_title}
                    onChange={(e) => handleSeoDataChange('meta_title', e.target.value)}
                    maxLength={60}
                  />
                  <div className="flex justify-between text-xs text-muted-foreground">
                    <span>Appears as the clickable headline in search results</span>
                    <span>{seoData.meta_title.length}/60</span>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="meta-description">Meta Description</Label>
                  <textarea
                    id="meta-description"
                    placeholder="Enter meta description for search engines (recommended: 150-160 characters)"
                    value={seoData.meta_description}
                    onChange={(e) => handleSeoDataChange('meta_description', e.target.value)}
                    className="w-full min-h-[100px] p-3 border rounded-md resize-vertical"
                    maxLength={160}
                  />
                  <div className="flex justify-between text-xs text-muted-foreground">
                    <span>Brief summary of the page content for search results</span>
                    <span>{seoData.meta_description.length}/160</span>
                  </div>
                </div>

                {/* SEO Preview */}
                <div className="border rounded-lg p-4 bg-gray-50 dark:bg-gray-800">
                  <h4 className="font-medium text-sm mb-2">Search Result Preview</h4>
                  <div className="space-y-1 text-sm">
                    <div className="text-blue-600 dark:text-blue-400 truncate">
                      {seoData.meta_title || englishTitle || "Page Title"}
                    </div>
                    <div className="text-green-600 dark:text-green-400 text-xs">
                      {formattedSlug ? `${typeof window !== 'undefined' ? window.location.origin : 'https://yoursite.com'}/${formattedSlug}` : "https://yoursite.com/page-slug"}
                    </div>
                    <div className="text-gray-600 dark:text-gray-300 line-clamp-2">
                      {seoData.meta_description || 
                       englishContent?.replace(/<[^>]*>/g, '').substring(0, 150) + '...' || 
                       "Page description will appear here..."}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-3 p-6 border-t">
              <Button
                variant="outline"
                onClick={() => setSeoModalOpen(false)}
              >
                Cancel
              </Button>
              <Button
                onClick={() => setSeoModalOpen(false)}
              >
                Save SEO Settings
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}