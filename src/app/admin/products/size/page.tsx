"use client";

import { useEffect, useState, useMemo } from "react";
import { Ruler, Plus, Trash2, Edit, X, Grid3X3, Globe } from "lucide-react";
import { toast, Toaster } from "react-hot-toast";
import Swal from "sweetalert2";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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

interface Size {
  id: number;
  name: string;
  is_active: "active" | "inactive";
  translations?: { [langCode: string]: string };
}

interface Language {
  language_id: number;
  code: string;
  name: string;
  is_active: boolean;
}

const SizesPage = () => {
  const [sizes, setSizes] = useState<Size[]>([]);
  const [languages, setLanguages] = useState<Language[]>([]);
  const [newSize, setNewSize] = useState("");
  const [translations, setTranslations] = useState<{ [langCode: string]: string }>({});
  const [selectedLang, setSelectedLang] = useState("");
  const [editSize, setEditSize] = useState<Size | null>(null);
  const [loading, setLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState<{ [key: string]: boolean }>({});

  const API_URL = process.env.NEXT_PUBLIC_API_URL;
console.log('size:-',sizes);
  // Generic API request helper
  const apiRequest = async (url: string, method: string, body?: any, successMessage?: string) => {
    try {
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: body ? JSON.stringify(body) : undefined,
      });
      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.error || "API error");
      }
      if (successMessage) toast.success(successMessage);
      return res.json();
    } catch (err: any) {
      toast.error(err.message);
      throw err;
    }
  };

  // Fetch sizes
  const fetchSizes = async () => {
    setLoading(true);
    try {
      const data = await apiRequest(`${API_URL}/api/settings/sizes`, "GET");
      setSizes(Array.isArray(data) ? data : data.sizes || []);
    } finally {
      setLoading(false);
    }
  };

  // Fetch languages
  const fetchLanguages = async () => {
    try {
      const data = await apiRequest(`${API_URL}/api/languages`, "GET");
      setLanguages(Array.isArray(data) ? data : data.languages || []);
    } catch {
      toast.error("Failed to load languages");
    }
  };

  useEffect(() => {
    fetchSizes();
    fetchLanguages();
  }, []);

  // Add new size
  const handleAddSize = async () => {
    if (!newSize.trim()) return toast.error("Size name required");
    setActionLoading((p) => ({ ...p, add: true }));
    try {
      await apiRequest(
        `${API_URL}/api/settings/sizes`,
        "POST",
        { name: newSize.trim(), translations },
        "Size added"
      );
      setNewSize("");
      setTranslations({});
      fetchSizes();
    } finally {
      setActionLoading((p) => ({ ...p, add: false }));
    }
  };

  // Delete size
  const handleDelete = async (id: number, name: string) => {
    const confirm = await Swal.fire({
      title: `Delete "${name}"?`,
      text: "This action cannot be undone!",
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Yes, delete",
      confirmButtonColor: "#d33",
    });
    if (!confirm.isConfirmed) return;

    setActionLoading((p) => ({ ...p, [id]: true }));
    try {
      await apiRequest(`${API_URL}/api/settings/sizes/${id}`, "DELETE", undefined, "Size deleted");
      fetchSizes();
    } finally {
      setActionLoading((p) => ({ ...p, [id]: false }));
    }
  };

  // Save edit
  const handleEditSave = async () => {
    if (!editSize) return;
    await apiRequest(
      `${API_URL}/api/settings/sizes/${editSize.id}`,
      "PUT",
      editSize,
      "Size updated"
    );
    setEditSize(null);
    fetchSizes();
  };

  // Add language input
  const addLanguageInput = (langCode: string) => {
    if (!translations[langCode]) setTranslations((p) => ({ ...p, [langCode]: "" }));
  };

  const sizeList = useMemo(
    () =>
      sizes.map((size) => (
        <Card
          key={size.id}
          className="p-4 flex flex-col items-center justify-between text-center transition-all bg-card hover:bg-accent/50 border rounded-lg"
        >
          <span className="text-2xl font-bold">{size.name}</span>
          <div className="flex items-center justify-between w-full mt-3">
            <Badge variant={size.is_active === "active" ? "default" : "secondary"}>
              {size.is_active}
            </Badge>
            <div className="flex gap-2">
              {/* Edit Button */}
              <Dialog>
                <DialogTrigger asChild>
                  <Button size="icon" variant="outline" onClick={() => setEditSize(size)}>
                    <Edit className="h-4 w-4" />
                  </Button>
                </DialogTrigger>
                {editSize?.id === size.id && (
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Edit Size</DialogTitle>
                      <DialogDescription>Update default English name</DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4">
                      <Label>English (Default)</Label>
                      <Input
                        value={editSize.name}
                        onChange={(e) =>
                          setEditSize((p) => (p ? { ...p, name: e.target.value } : p))
                        }
                      />
                      <Button onClick={handleEditSave} className="w-full">
                        Save Changes
                      </Button>
                    </div>
                  </DialogContent>
                )}
              </Dialog>

              {/* Translate Button */}
              <Dialog>
  <DialogTrigger asChild>
    <Button
      size="icon"
      variant="secondary"
      onClick={() => setEditSize(size)}
    >
      <Globe className="h-4 w-4" />
    </Button>
  </DialogTrigger>
  {editSize?.id === size.id && (
    <DialogContent>
      <DialogHeader>
        <DialogTitle>Translate Size</DialogTitle>
        <DialogDescription>
          Add or update translations for other languages
        </DialogDescription>
      </DialogHeader>

      <div className="space-y-3">
        {languages
          .filter((l) => l.code !== "en")
          .map((lang) => {
            const currentTranslation = editSize.translations?.[lang.code] || {
              label: "",
              description: "",
            };

            return (
              <div key={lang.code} className="space-y-1">
                <Label>{lang.name} Label</Label>
                <Input
                  placeholder={`Label in ${lang.name}`}
                  value={currentTranslation.label}
                  onChange={(e) =>
                    setEditSize((p) =>
                      p
                        ? {
                            ...p,
                            translations: {
                              ...p.translations,
                              [lang.code]: {
                                ...currentTranslation,
                                label: e.target.value,
                              },
                            },
                          }
                        : p
                    )
                  }
                />

                
              </div>
            );
          })}

        <Button onClick={handleEditSave} className="w-full">
          Save Translations
        </Button>
      </div>
    </DialogContent>
  )}
</Dialog>


              {/* Delete */}
              <Button
                size="icon"
                variant="destructive"
                onClick={() => handleDelete(size.id, size.name)}
                disabled={actionLoading[size.id]}
              >
                {actionLoading[size.id] ? (
                  <div className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full" />
                ) : (
                  <Trash2 className="h-4 w-4" />
                )}
              </Button>
            </div>
          </div>
        </Card>
      )),
    [sizes, editSize, actionLoading, languages]
  );

  return (
    <div className="container mx-auto py-6 space-y-6">
      <Toaster position="top-right" />
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-2">
            <Ruler className="h-8 w-8" /> Size Management
          </h1>
          <p className="text-muted-foreground mt-2">
            Manage product sizes and translations
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Add New Size */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Plus className="h-5 w-5" /> Add Size
            </CardTitle>
            <CardDescription>Define a new product size</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label>English (Default)</Label>
              <Input
                placeholder="Size Name"
                value={newSize}
                onChange={(e) => setNewSize(e.target.value)}
              />
            </div>

            <div>
              <Label>Other Languages</Label>
              <Select
                onValueChange={(val) => {
                  setSelectedLang(val);
                  addLanguageInput(val);
                }}
                value={selectedLang}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select a language" />
                </SelectTrigger>
                <SelectContent>
                  {languages
                    .filter((l) => l.code !== "en" && !translations[l.code])
                    .map((lang) => (
                   
                      <SelectItem key={lang.language_id} value={lang.code}>
                        {lang.name}
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>

              {Object.entries(translations).map(([code, value]) => {
                const lang = languages.find((l) => l.code === code);
                if (!lang) return null;
                return (
                  <div key={code} className="flex items-center gap-2 mt-2">
                    <Input
                      placeholder={`Size in ${lang.name}`}
                      value={value}
                      onChange={(e) =>
                        setTranslations((p) => ({ ...p, [code]: e.target.value }))
                      }
                    />
                    <Button
                      size="sm"
                      variant="destructive"
                      onClick={() =>
                        setTranslations((p) => {
                          const t = { ...p };
                          delete t[code];
                          return t;
                        })
                      }
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                );
              })}
            </div>

            <Button
              onClick={handleAddSize}
              disabled={actionLoading.add || !newSize.trim()}
              className="w-full"
            >
              {actionLoading.add ? "Adding..." : "Add Size"}
            </Button>
          </CardContent>
        </Card>

        {/* Sizes List */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Grid3X3 className="h-5 w-5" /> Available Sizes
            </CardTitle>
            <CardDescription>{sizes.length} size(s) available</CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="text-center py-6">Loading...</div>
            ) : sizes.length === 0 ? (
              <div className="text-center text-muted-foreground py-6">
                No sizes found. Add one above.
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                {sizeList}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default SizesPage;
