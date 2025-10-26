"use client"
import React, { useState, useEffect } from 'react';
import { Card, CardHeader, CardTitle, CardContent, CardFooter } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { Loader2, Save, Eye, Code, Facebook, Search, Globe, Smartphone } from "lucide-react";
import { toast } from "react-hot-toast";

interface SEOData {
  // Basic SEO
  site_title: string;
  site_description: string;
  site_keywords: string;

  
  // Social Media
  og_title: string;
  og_description: string;
  og_image: string;

  // Analytics & Tracking
  google_analytics_id: string;
  google_analytics_script: string;
  google_tag_manager_id: string;
  facebook_pixel_id: string;
  
  // Additional Scripts
  header_scripts: string;
  footer_scripts: string;
  
  // Settings
  enable_analytics: boolean;
  enable_facebook_pixel: boolean;
  enable_google_ads: boolean;
  structured_data: string;
}

const GlobalSeo = () => {
  const [seoData, setSeoData] = useState<SEOData>({
    site_title: '',
    site_description: '',
    site_keywords: '',
    og_title: '',
    og_description: '',
    og_image: '',
    google_analytics_id: '',
    google_analytics_script: '',
    google_tag_manager_id: '',
    facebook_pixel_id: '',
    header_scripts: '',
    footer_scripts: '',
    enable_analytics: false,
    enable_facebook_pixel: false,
    enable_google_ads: false,
    structured_data: ''
  });

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState('basic');
  const API_URL = process.env.NEXT_PUBLIC_API_URL;
  // Load existing SEO settings
  useEffect(() => {
    fetchSEOSettings();
  }, []);

const fetchSEOSettings = async () => {
  setLoading(true);
  try {
    const response = await fetch(`${API_URL}/api/settings/global_seo`);
    if (response.ok) {
      const data = await response.json();
console.log('check data:-',data);
      // Map nested JSON to flat state
      const flatData: SEOData = {
        site_title: data.basic_seo?.site_title || '',
        site_description: data.basic_seo?.site_description || '',
        site_keywords: data.basic_seo?.site_keywords || '',

        og_title: data.social_media?.og_title || '',
        og_description: data.social_media?.og_description || '',
        og_image: data.social_media?.og_image || '',

        google_analytics_id: data.analytics?.google_analytics_id || '',
        google_analytics_script: data.analytics?.google_analytics_script || '',
        google_tag_manager_id: data.analytics?.google_tag_manager_id || '',
        facebook_pixel_id: data.analytics?.facebook_pixel_id || '',

        header_scripts: data.additional_scripts?.header_scripts || '',
        footer_scripts: data.additional_scripts?.footer_scripts || '',

        enable_analytics: data.settings?.enable_analytics || false,
        enable_facebook_pixel: data.settings?.enable_facebook_pixel || false,
        enable_google_ads: data.settings?.enable_google_ads || false,
        structured_data: data.structured_data || ''
      };

      setSeoData(flatData);
    }
  } catch (error) {
    console.error('Error fetching SEO settings:', error);
    toast.error('Failed to load SEO settings');
  } finally {
    setLoading(false);
  }
};


const handleSave = async () => {
  setSaving(true);
  try {
    // Map flat state to nested JSON for DB
    const payload = {
      basic_seo: {
        site_title: seoData.site_title,
        site_description: seoData.site_description,
        site_keywords: seoData.site_keywords
      },
      social_media: {
        og_title: seoData.og_title,
        og_description: seoData.og_description,
        og_image: seoData.og_image
      },
      analytics: {
        google_analytics_id: seoData.google_analytics_id,
        google_analytics_script: seoData.google_analytics_script,
        google_tag_manager_id: seoData.google_tag_manager_id,
        facebook_pixel_id: seoData.facebook_pixel_id
      },
      additional_scripts: {
        header_scripts: seoData.header_scripts,
        footer_scripts: seoData.footer_scripts
      },
      settings: {
        enable_analytics: seoData.enable_analytics,
        enable_facebook_pixel: seoData.enable_facebook_pixel,
        enable_google_ads: seoData.enable_google_ads
      },
      structured_data: seoData.structured_data || '' // Ensure this is included
    };

    console.log('Sending payload:', payload); // Debug log

    const response = await fetch(`${API_URL}/api/settings/global_seo`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    if (response.ok) {
      toast.success('SEO settings saved successfully!');
    } else {
      throw new Error('Failed to save');
    }
  } catch (error) {
    console.error('Error saving SEO settings:', error);
    toast.error('Failed to save SEO settings');
  } finally {
    setSaving(false);
  }
};


  const handleInputChange = (field: keyof SEOData, value: string | boolean) => {
    setSeoData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  // Generate Google Analytics script from ID
  const generateGoogleAnalyticsScript = (id: string) => {
    if (!id) return '';
    
    // Check if it's GA4 (G-) or Universal Analytics (UA-)
    if (id.startsWith('G-')) {
      return `<!-- Google tag (gtag.js) -->
<script async src="https://www.googletagmanager.com/gtag/js?id=${id}"></script>
<script>
  window.dataLayer = window.dataLayer || [];
  function gtag(){dataLayer.push(arguments);}
  gtag('js', new Date());
  gtag('config', '${id}');
</script>`;
    } else if (id.startsWith('UA-')) {
      return `<!-- Google Analytics -->
<script>
  (function(i,s,o,g,r,a,m){i['GoogleAnalyticsObject']=r;i[r]=i[r]||function(){
  (i[r].q=i[r].q||[]).push(arguments)},i[r].l=1*new Date();a=s.createElement(o),
  m=s.getElementsByTagName(o)[0];a.async=1;a.src=g;m.parentNode.insertBefore(a,m)
  })(window,document,'script','https://www.google-analytics.com/analytics.js','ga');
  ga('create', '${id}', 'auto');
  ga('send', 'pageview');
</script>`;
    } else {
      return `<!-- Invalid Google Analytics ID -->`;
    }
  };

  // Auto-generate script when ID changes
  useEffect(() => {
    if (seoData.google_analytics_id && !seoData.google_analytics_script) {
      const script = generateGoogleAnalyticsScript(seoData.google_analytics_id);
      setSeoData(prev => ({
        ...prev,
        google_analytics_script: script
      }));
    }
  }, [seoData.google_analytics_id]);

  const previewMetaTags = () => {
    const previewWindow = window.open('', 'seo-preview', 'width=800,height=600');
    if (previewWindow) {
      previewWindow.document.write(`
        <html>
          <head>
            <title>${seoData.site_title || 'Your Site Title'}</title>
            <meta name="description" content="${seoData.site_description || ''}">
            <meta name="keywords" content="${seoData.site_keywords || ''}">
            <meta property="og:title" content="${seoData.og_title || seoData.site_title || ''}">
            <meta property="og:description" content="${seoData.og_description || seoData.site_description || ''}">
            ${seoData.og_image ? `<meta property="og:image" content="${seoData.og_image}">` : ''}
          </head>
          <body>
            <h1>SEO Preview</h1>
            <p>This is how your site might appear in search results and social media.</p>
            <div style="border: 1px solid #ccc; padding: 15px; margin: 20px; border-radius: 8px;">
              <h3 style="color: #1a0dab; margin: 0 0 5px 0;">${seoData.site_title || 'Your Site Title'}</h3>
              <p style="color: #006621; margin: 0 0 5px 0; font-size: 14px;">${window.location.origin}</p>
              <p style="color: #545454; margin: 0; font-size: 14px;">${seoData.site_description || 'Site description will appear here...'}</p>
            </div>
          </body>
        </html>
      `);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-64">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Global SEO Settings</h1>
          <p className="text-muted-foreground">Manage your site's search engine optimization and tracking</p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            onClick={previewMetaTags}
            className="flex items-center gap-2"
          >
            <Eye className="h-4 w-4" />
            Preview
          </Button>
          <Button
            onClick={handleSave}
            disabled={saving}
            className="flex items-center gap-2"
          >
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            Save Changes
          </Button>
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <TabsList className="grid grid-cols-2 md:grid-cols-5">
          <TabsTrigger value="basic" className="flex items-center gap-2">
            <Search className="h-4 w-4" />
            Basic SEO
          </TabsTrigger>
          <TabsTrigger value="social" className="flex items-center gap-2">
            <Facebook className="h-4 w-4" />
            Social Media
          </TabsTrigger>
          <TabsTrigger value="analytics" className="flex items-center gap-2">
            Analytics
          </TabsTrigger>
          <TabsTrigger value="scripts" className="flex items-center gap-2">
            <Code className="h-4 w-4" />
            Scripts
          </TabsTrigger>
        </TabsList>

        {/* Basic SEO Tab */}
        <TabsContent value="basic" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Search className="h-5 w-5" />
                Basic SEO Settings
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="site_title">Site Title *</Label>
                  <Input
                    id="site_title"
                    placeholder="Your Website Name"
                    value={seoData.site_title}
                    onChange={(e) => handleInputChange('site_title', e.target.value)}
                    maxLength={60}
                  />
                  <div className="flex justify-between text-xs text-muted-foreground">
                    <span>Appears in browser tab and search results</span>
                    <span>{seoData.site_title.length}/60</span>
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="site_description">Site Description *</Label>
                <Textarea
                  id="site_description"
                  placeholder="Brief description of your website for search engines"
                  value={seoData.site_description}
                  onChange={(e) => handleInputChange('site_description', e.target.value)}
                  maxLength={160}
                  rows={3}
                />
                <div className="flex justify-between text-xs text-muted-foreground">
                  <span>Appears in search results below the title</span>
                  <span>{seoData.site_description.length}/160</span>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="site_keywords">Keywords</Label>
                <Input
                  id="site_keywords"
                  placeholder="ecommerce, online shopping, products"
                  value={seoData.site_keywords}
                  onChange={(e) => handleInputChange('site_keywords', e.target.value)}
                />
                <p className="text-xs text-muted-foreground">
                  Separate keywords with commas (less important for modern SEO but still used)
                </p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Social Media Tab */}
        <TabsContent value="social" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Facebook className="h-5 w-5" />
                Open Graph (Facebook & LinkedIn)
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="og_title">OG Title</Label>
                  <Input
                    id="og_title"
                    placeholder="Title for social media sharing"
                    value={seoData.og_title}
                    onChange={(e) => handleInputChange('og_title', e.target.value)}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="og_image">OG Image URL</Label>
                  <Input
                    id="og_image"
                    placeholder="https://yoursite.com/og-image.jpg"
                    value={seoData.og_image}
                    onChange={(e) => handleInputChange('og_image', e.target.value)}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="og_description">OG Description</Label>
                <Textarea
                  id="og_description"
                  placeholder="Description for social media sharing"
                  value={seoData.og_description}
                  onChange={(e) => handleInputChange('og_description', e.target.value)}
                  rows={3}
                />
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Analytics Tab */}
        <TabsContent value="analytics" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                Analytics & Tracking
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Google Analytics Section */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label>Google Analytics</Label>
                    <p className="text-sm text-muted-foreground">
                      Track website traffic and user behavior
                    </p>
                  </div>
                  <Switch
                    checked={seoData.enable_analytics}
                    onCheckedChange={(checked) => handleInputChange('enable_analytics', checked)}
                  />
                </div>

                {seoData.enable_analytics && (
                  <div className="space-y-4 pl-4 border-l-2 border-primary">
                    <div className="space-y-2">
                      <Label htmlFor="google_analytics_id">Google Analytics ID</Label>
                      <Input
                        id="google_analytics_id"
                        placeholder="G-XXXXXXXXXX or UA-XXXXXXXXX-X"
                        value={seoData.google_analytics_id}
                        onChange={(e) => handleInputChange('google_analytics_id', e.target.value)}
                      />
                      <p className="text-xs text-muted-foreground">
                        Enter your Google Analytics tracking ID (GA4: G-XXXXXXXXXX, Universal: UA-XXXXXXXXX-X)
                      </p>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="google_analytics_script">Google Analytics Script</Label>
                      <Textarea
                        id="google_analytics_script"
                        placeholder="Google Analytics tracking code will be generated automatically..."
                        value={seoData.google_analytics_script}
                        onChange={(e) => handleInputChange('google_analytics_script', e.target.value)}
                        rows={8}
                        className="font-mono text-sm"
                      />
                      <div className="flex justify-between text-xs text-muted-foreground">
                        <span>This script will be automatically inserted in your site's header</span>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            const script = generateGoogleAnalyticsScript(seoData.google_analytics_id);
                            handleInputChange('google_analytics_script', script);
                            toast.success('Script regenerated');
                          }}
                        >
                          Regenerate
                        </Button>
                      </div>
                    </div>

                    {seoData.google_analytics_script && (
                      <div className="p-3 bg-green-50 border border-green-200 rounded-md">
                        <div className="flex items-center gap-2 text-green-800 text-sm">
                          <Badge variant="outline" className="bg-green-100 text-green-800">
                            Ready
                          </Badge>
                          <span>Google Analytics script is ready to be deployed</span>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>

              <Separator />

              {/* Facebook Pixel Section */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label>Facebook Pixel</Label>
                    <p className="text-sm text-muted-foreground">
                      Track conversions and build audiences
                    </p>
                  </div>
                  <Switch
                    checked={seoData.enable_facebook_pixel}
                    onCheckedChange={(checked) => handleInputChange('enable_facebook_pixel', checked)}
                  />
                </div>

                {seoData.enable_facebook_pixel && (
                  <div className="space-y-2 pl-4 border-l-2 border-primary">
                    <Label htmlFor="facebook_pixel_id">Facebook Pixel ID</Label>
                    <Input
                      id="facebook_pixel_id"
                      placeholder="XXXXXXXXXXXXXXX"
                      value={seoData.facebook_pixel_id}
                      onChange={(e) => handleInputChange('facebook_pixel_id', e.target.value)}
                    />
                    <p className="text-xs text-muted-foreground">
                      Your Facebook Pixel ID from Facebook Business Manager
                    </p>
                  </div>
                )}
              </div>

              <Separator />

              {/* Google Tag Manager Section */}
              <div className="space-y-2">
                <Label htmlFor="google_tag_manager_id">Google Tag Manager ID</Label>
                <Input
                  id="google_tag_manager_id"
                  placeholder="GTM-XXXXXXX"
                  value={seoData.google_tag_manager_id}
                  onChange={(e) => handleInputChange('google_tag_manager_id', e.target.value)}
                />
                <p className="text-xs text-muted-foreground">
                  Your Google Tag Manager container ID
                </p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Scripts Tab */}
        <TabsContent value="scripts" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Code className="h-5 w-5" />
                Custom Scripts
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="header_scripts">Header Scripts</Label>
                <Textarea
                  id="header_scripts"
                  placeholder='<script>/* Your tracking codes */</script>'
                  value={seoData.header_scripts}
                  onChange={(e) => handleInputChange('header_scripts', e.target.value)}
                  rows={6}
                />
                <p className="text-xs text-muted-foreground">
                  These scripts will be added to the &lt;head&gt; section of every page
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="footer_scripts">Footer Scripts</Label>
                <Textarea
                  id="footer_scripts"
                  placeholder='<script>/* Analytics and tracking */</script>'
                  value={seoData.footer_scripts}
                  onChange={(e) => handleInputChange('footer_scripts', e.target.value)}
                  rows={6}
                />
                <p className="text-xs text-muted-foreground">
                  These scripts will be added before the closing &lt;/body&gt; tag
                </p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Quick Stats */}
      <Card>
        <CardHeader>
          <CardTitle>SEO Status</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="text-center">
              <Badge variant={seoData.site_title ? "default" : "destructive"}>
                {seoData.site_title ? "Complete" : "Missing"}
              </Badge>
              <p className="text-sm mt-1">Site Title</p>
            </div>
            <div className="text-center">
              <Badge variant={seoData.site_description ? "default" : "destructive"}>
                {seoData.site_description ? "Complete" : "Missing"}
              </Badge>
              <p className="text-sm mt-1">Description</p>
            </div>
            <div className="text-center">
              <Badge variant={seoData.google_analytics_id ? "default" : "secondary"}>
                {seoData.google_analytics_id ? "Active" : "Inactive"}
              </Badge>
              <p className="text-sm mt-1">Google Analytics</p>
            </div>
            <div className="text-center">
              <Badge variant={seoData.facebook_pixel_id ? "default" : "secondary"}>
                {seoData.facebook_pixel_id ? "Active" : "Inactive"}
              </Badge>
              <p className="text-sm mt-1">Facebook Pixel</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default GlobalSeo;