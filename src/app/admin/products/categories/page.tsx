"use client";

import { useEffect, useState, useMemo } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Plus,
  Tag,
  Trash2,
  Edit,
  Check,
  X,
  Grid3X3,
  Languages,
  Globe,
} from "lucide-react";
import { toast, Toaster } from "react-hot-toast";
import Swal from "sweetalert2";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";

interface CategoryTranslation {
  language_id: number;
  name: string;
  description?: string;
}

interface Category {
  id: number;
  name: string;
  description?: string;
  is_active: "active" | "inactive";
  created_at: string;
  translations?: CategoryTranslation[];
}

interface Language {
  language_id: number;
  code: string;
  name: string;
  is_active: boolean;
  direction?: "ltr" | "rtl";
}

const formSchema = z.object({
  name: z.string().min(1, { message: "Name is required" }).max(100, { message: "Name must be 100 characters or less" }),
  description: z.string().max(500, { message: "Description must be 500 characters or less" }).optional(),
});

const CategoriesPage = () => {
  const [categories, setCategories] = useState<Category[]>([]);
  const [languages, setLanguages] = useState<Language[]>([]);
  const [loading, setLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState<{ [key: string]: boolean }>({});
  const [editingId, setEditingId] = useState<number | null>(null);
  const [newCategoryTranslations, setNewCategoryTranslations] = useState<CategoryTranslation[]>([]);
  const [tempTranslations, setTempTranslations] = useState<CategoryTranslation[]>([]);
  const [translationModalOpen, setTranslationModalOpen] = useState(false);
  const [selectedLanguage, setSelectedLanguage] = useState<Language | null>(null);
  const [currentTranslation, setCurrentTranslation] = useState<{name: string; description: string}>({name: "", description: ""});

  const API_URL = process.env.NEXT_PUBLIC_API_URL;

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: { name: "", description: "" },
  });

  const rtlLanguages = ["ar", "he", "fa", "ur"];
  const getLanguageDirection = (code: string): "ltr" | "rtl" =>
    rtlLanguages.includes(code.toLowerCase()) ? "rtl" : "ltr";

  const apiRequest = async (url: string, method: string, body?: any, successMessage?: string) => {
    try {
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: body ? JSON.stringify(body) : undefined,
      });
      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.error || `Failed to ${method.toLowerCase()} category`);
      }
      if (successMessage) toast.success(successMessage);
      return res;
    } catch (err: any) {
      console.error(err);
      toast.error(err.message || "An error occurred.");
      throw err;
    }
  };

  const fetchCategories = async () => {
    if (!API_URL) return toast.error("API URL not configured");
    setLoading(true);
    try {
      const res = await apiRequest(`${API_URL}/api/categories`, "GET");
      const data = await res.json();
      setCategories(Array.isArray(data) ? data : data.categories || []);
    } finally {
      setLoading(false);
    }
  };

  const fetchLanguages = async () => {
    setLoading(true);
    try {
      const res = await apiRequest(`${API_URL}/api/languages`, "GET");
      const data = await res.json();
      const langs = Array.isArray(data) ? data : data.languages || [];
      setLanguages(langs.map((l: Language) => ({ ...l, direction: getLanguageDirection(l.code) })));
    } finally {
      setLoading(false);
    }
  };

  const handleAddCategory = async (data: z.infer<typeof formSchema>) => {
    setActionLoading(prev => ({ ...prev, add: true }));
    try {
      const categoryData = { ...data, translations: newCategoryTranslations };
      await apiRequest(`${API_URL}/api/categories`, "POST", categoryData, `Category added with ${newCategoryTranslations.length} translation(s)!`);
      form.reset();
      setNewCategoryTranslations([]);
      fetchCategories();
    } finally {
      setActionLoading(prev => ({ ...prev, add: false }));
    }
  };

  const handleDeleteCategory = async (id: number) => {
    const result = await Swal.fire({
      title: "Are you sure?",
      text: "This category will be permanently deleted!",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#d33",
      cancelButtonColor: "#3085d6",
      confirmButtonText: "Yes, delete it!",
      cancelButtonText: "Cancel",
    });
    if (!result.isConfirmed) return;

    setActionLoading(prev => ({ ...prev, [id]: true }));
    try {
      await apiRequest(`${API_URL}/api/categories/${id}`, "DELETE");
      Swal.fire({ icon: "success", title: "Deleted!", text: "Category deleted successfully!", timer: 1500, showConfirmButton: false });
      fetchCategories();
    } finally {
      setActionLoading(prev => ({ ...prev, [id]: false }));
    }
  };

  const toggleCategoryStatus = async (id: number, currentStatus: "active" | "inactive") => {
    setActionLoading(prev => ({ ...prev, [id]: true }));
    try {
      await apiRequest(`${API_URL}/api/categories/${id}`, "PUT", { is_active: currentStatus === "active" ? "inactive" : "active" }, `Category marked as ${currentStatus === "active" ? "inactive" : "active"}!`);
      fetchCategories();
    } finally {
      setActionLoading(prev => ({ ...prev, [id]: false }));
    }
  };

  const startEditing = (category: Category) => {
    setEditingId(category.id);
    form.setValue("name", category.name);
    form.setValue("description", category.description || "");
setTempTranslations(Array.isArray(category.translations) ? category.translations : []);
    setSelectedLanguage(null);
    setCurrentTranslation({ name: "", description: "" });
    setTranslationModalOpen(false);
  };

  const cancelEditing = () => {
    setEditingId(null);
    form.reset();
    setTempTranslations([]);
  };

  const handleSaveEdit = async (id: number, data: z.infer<typeof formSchema>) => {
    setActionLoading(prev => ({ ...prev, [id]: true }));
    try {
      const payload = { ...data, translations: tempTranslations };
      await apiRequest(`${API_URL}/api/categories/${id}`, "PUT", payload, "Category updated successfully!");
      setEditingId(null);
      form.reset();
      setTempTranslations([]);
      fetchCategories();
    } finally {
      setActionLoading(prev => ({ ...prev, [id]: false }));
    }
  };

const handleOpenTranslationModal = (category?: Category) => {
  if (category && category.translations) {
    const initialTranslations: CategoryTranslation[] = Object.entries(category.translations)
      .map(([langCode, value]) => {
        const lang = languages.find(l => l.code === langCode);
        if (!lang) return null; // skip unknown languages
        return {
          language_id: lang.language_id,
          name: value.name,
          description: value.description,
        };
      })
      .filter(Boolean) as CategoryTranslation[];

    setTempTranslations(initialTranslations);
  } else {
    setTempTranslations([...newCategoryTranslations]);
  }

  // Reset current selection
  setSelectedLanguage(null);
  setCurrentTranslation({ name: "", description: "" });
  setTranslationModalOpen(true);
};




const handleLanguageChange = (languageId: string) => {
  const language = languages.find(l => l.language_id.toString() === languageId);
  if (!language) return;

  // Save unsaved translation if exists
  if (selectedLanguage && (currentTranslation.name.trim() || currentTranslation.description.trim())) {
    handleSaveCurrentTranslation();
  }

  setSelectedLanguage(language);

  // Populate currentTranslation with existing value if available
  const existing = tempTranslations.find(t => t.language_id === language.language_id);
  if (existing) {
    setCurrentTranslation({
      name: existing.name,
      description: existing.description || "",
    });
  } else {
    setCurrentTranslation({ name: "", description: "" });
  }
};



  const handleSaveCurrentTranslation = () => {
    if (!selectedLanguage) return;
    if (!currentTranslation.name.trim()) return toast.error("Please enter a translated name");

    const translation: CategoryTranslation = { language_id: selectedLanguage.language_id, name: currentTranslation.name.trim(), description: currentTranslation.description.trim() || undefined };
    const idx = tempTranslations.findIndex(t => t.language_id === selectedLanguage.language_id);
    const updatedTranslations = idx >= 0 ? tempTranslations.map((t,i)=> i===idx? translation: t) : [...tempTranslations, translation];
    setTempTranslations(updatedTranslations);
    toast.success(`Translation saved for ${selectedLanguage.name}`);
  };

  const handleSaveAllTranslations = () => {
    if (selectedLanguage && currentTranslation.name.trim()) handleSaveCurrentTranslation();
    if (editingId) {
      setTempTranslations([...tempTranslations]);
    } else {
      setNewCategoryTranslations(tempTranslations);
    }
    setTranslationModalOpen(false);
    if (tempTranslations.length > 0) toast.success(`${tempTranslations.length} translation(s) saved!`);
    else toast.info("No translations saved.");
  };

  const handleDeleteTranslation = (languageId: number) => {
    const updatedTranslations = tempTranslations.filter(t => t.language_id !== languageId);
    setTempTranslations(updatedTranslations);
    if (selectedLanguage?.language_id === languageId) setCurrentTranslation({ name: "", description: "" });
    toast.success("Translation removed");
  };

  const getAvailableLanguages = () => languages.filter(l => l.is_active && l.code !== "en");

  const handleCloseTranslationModal = () => {
    setTranslationModalOpen(false);
    setSelectedLanguage(null);
    setCurrentTranslation({ name: "", description: "" });
    if (!editingId) setTempTranslations([]);
  };

  useEffect(() => {
    fetchCategories();
    fetchLanguages();
  }, []);

  const categoryList = useMemo(() => categories.map(category => (
    <div key={category.id} className="flex flex-col items-start justify-between p-4 border rounded-lg bg-card hover:bg-accent/50 transition-colors group relative">
      {editingId === category.id ? (
        <Form {...form}>
          <form className="w-full space-y-2" onSubmit={form.handleSubmit(data => handleSaveEdit(category.id, data))}>
            <FormField control={form.control} name="name" render={({ field }) => (
              <FormItem>
                <FormControl>
                  <Input {...field} className="h-8 text-sm" autoFocus aria-label={`Edit category ${category.name}`} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )} />
            <FormField control={form.control} name="description" render={({ field }) => (
              <FormItem>
                <FormControl>
                  <Textarea {...field} rows={3} className="text-sm" aria-label={`Edit description for ${category.name}`} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )} />

            {/* Translation Modal Trigger */}
            <Button type="button" variant="outline" size="sm" onClick={() => handleOpenTranslationModal(category)}>
              <Languages className="h-4 w-4 mr-1" /> Manage Translations
            </Button>

            {/* Display saved translations */}
            {tempTranslations.length > 0 && (
              <div className="flex flex-wrap gap-2 mt-2">
                {tempTranslations.map(t => {
                  const lang = languages.find(l => l.language_id === t.language_id);
                  return (
                    <Badge key={t.language_id} variant="secondary" className="flex items-center gap-1">
                      {lang?.code}
                      <button onClick={() => handleDeleteTranslation(t.language_id)}>
                        <X className="h-3 w-3" />
                      </button>
                    </Badge>
                  );
                })}
              </div>
            )}

            <div className="flex gap-1 mt-2 justify-center">
              <Button size="sm" variant="ghost" type="submit" disabled={actionLoading[category.id]} className="h-6 w-6 p-0 text-green-600 hover:text-green-700 hover:bg-green-50">
                <Check className="h-3 w-3" />
              </Button>
              <Button size="sm" variant="ghost" onClick={cancelEditing} className="h-6 w-6 p-0 text-red-600 hover:text-red-700 hover:bg-red-50">
                <X className="h-3 w-3" />
              </Button>
            </div>
          </form>
        </Form>
      ) : (
        <>
          <div className="flex-1">
            <div className="flex items-center gap-2">
              <span className="text-lg font-bold text-foreground">{category.name}</span>
              <Badge variant={category.is_active === "active" ? "default" : "secondary"} className="cursor-pointer text-xs" onClick={() => toggleCategoryStatus(category.id, category.is_active)}>
                {category.is_active === "active" ? "Active" : "Inactive"}
              </Badge>
            </div>
            <p className="text-sm text-muted-foreground mt-1 line-clamp-2">{category.description || "No description"}</p>
          </div>
          <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity mt-2">
            <Button size="sm" variant="ghost" onClick={() => startEditing(category)} disabled={actionLoading[category.id]} className="h-6 w-6 p-0">
              <Edit className="h-3 w-3" />
            </Button>
            <Button size="sm" variant="ghost" onClick={() => handleDeleteCategory(category.id)} disabled={actionLoading[category.id]} className="h-6 w-6 p-0 text-red-600 hover:text-red-700 hover:bg-red-50">
              <Trash2 className="h-3 w-3" />
            </Button>
            <Button size="sm" variant="ghost" onClick={() => handleOpenTranslationModal(category)} className="h-6 w-6 p-0 text-blue-600 hover:text-blue-700 hover:bg-blue-50">
              <Languages className="h-3 w-3" />
            </Button>
          </div>
        </>
      )}
    </div>
  )), [categories, editingId, actionLoading, tempTranslations, form, languages]);

  return (
    <div className="container mx-auto py-6 space-y-6">
      <Toaster position="top-right" />
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight flex items-center gap-2">
            <Tag className="h-8 w-8" />
            Category Management
          </h1>
          <p className="text-muted-foreground mt-2">Manage your product categories and their descriptions</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Add Category Card */}
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Plus className="h-5 w-5" /> Add New Category
              {languages.length > 0 && (
                <Badge variant="outline" className="ml-2">
                  <Globe className="w-3 h-3 mr-1" /> Multi-language
                </Badge>
              )}
            </CardTitle>
            <CardDescription>Create a new category for your products</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Form {...form}>
              <form className="space-y-4" onSubmit={form.handleSubmit(handleAddCategory)}>
                <FormField control={form.control} name="name" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Name (English)</FormLabel>
                    <FormControl><Input {...field} placeholder="e.g., Electronics" dir="ltr" /></FormControl>
                    <FormDescription>Enter category name in English.</FormDescription>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="description" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Description (English)</FormLabel>
                    <FormControl><Textarea {...field} rows={3} placeholder="Enter category description" dir="ltr" /></FormControl>
                    <FormDescription>Write a brief description in English.</FormDescription>
                    <FormMessage />
                  </FormItem>
                )} />

                {/* Translation Modal */}
                <Button type="button" variant="outline" size="sm" onClick={() => handleOpenTranslationModal()}>
                  <Languages className="h-4 w-4 mr-1" /> Manage Translations
                </Button>

                {/* Display new translations */}
                {newCategoryTranslations.length > 0 && (
                  <div className="flex flex-wrap gap-2 mt-2">
                    {newCategoryTranslations.map(t => {
                      const lang = languages.find(l => l.language_id === t.language_id);
                      return (
                        <Badge key={t.language_id} variant="secondary" className="flex items-center gap-1">
                          {lang?.code}
                          <button onClick={() => setNewCategoryTranslations(newCategoryTranslations.filter(tt => tt.language_id !== t.language_id))}>
                            <X className="h-3 w-3" />
                          </button>
                        </Badge>
                      );
                    })}
                  </div>
                )}

                <Button type="submit" disabled={actionLoading.add} className="w-full">
                  Add Category
                </Button>
              </form>
            </Form>
          </CardContent>
        </Card>

        {/* Categories List */}
        <div className="lg:col-span-2 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-4">
          {categoryList}
        </div>
      </div>

      {/* Translation Dialog */}
      <Dialog open={translationModalOpen} onOpenChange={handleCloseTranslationModal}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Manage Translations</DialogTitle>
            <DialogDescription>Add or edit translations for multiple languages</DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <Select onValueChange={handleLanguageChange} value={selectedLanguage?.language_id.toString() || ""}>
              <SelectTrigger>
                <SelectValue placeholder="Select language" />
              </SelectTrigger>
              <SelectContent>
                {getAvailableLanguages().map(lang => (
                  <SelectItem key={lang.language_id} value={lang.language_id.toString()}>{lang.name} ({lang.code})</SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Input
              placeholder="Translated name"
              value={currentTranslation.name}
              onChange={e => setCurrentTranslation(prev => ({ ...prev, name: e.target.value }))}
              dir={selectedLanguage?.direction || "ltr"}
            />
            <Textarea
              placeholder="Translated description"
              value={currentTranslation.description}
              onChange={e => setCurrentTranslation(prev => ({ ...prev, description: e.target.value }))}
              rows={3}
              dir={selectedLanguage?.direction || "ltr"}
            />

            <div className="flex gap-2">
              <Button variant="outline" onClick={handleSaveCurrentTranslation} disabled={!selectedLanguage}>Save Translation</Button>
              <Button variant="secondary" onClick={handleSaveAllTranslations}>Done</Button>
            </div>

            {tempTranslations.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {tempTranslations.map(t => {
                  const lang = languages.find(l => l.language_id === t.language_id);
                  return (
                    <Badge key={t.language_id} variant="secondary" className="flex items-center gap-1">
                      {lang?.code}
                      <button onClick={() => handleDeleteTranslation(t.language_id)}><X className="h-3 w-3" /></button>
                    </Badge>
                  );
                })}
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default CategoriesPage;
