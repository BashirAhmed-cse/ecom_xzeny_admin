"use client";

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
import { X, Upload, Plus, GripVertical, Star, Palette } from "lucide-react";
import { useState, useEffect } from "react";

interface ColorVariant {
  color_id: string;
  color_name: string;
  color_hex: string;
  inventory: number;
  images: { previews: string[]; files: File[] };
}

interface ColorVariantManagerProps {
  variants: ColorVariant[];
  onVariantChange: (variants: ColorVariant[]) => void;
}

export default function ColorVariantManager({
  variants,
  onVariantChange,
}: ColorVariantManagerProps) {
  const [showColorForm, setShowColorForm] = useState(false);
  const [colorName, setColorName] = useState("");
  const [colorHex, setColorHex] = useState("#3b82f6");
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);
  const [isDragOver, setIsDragOver] = useState(false);

  // ✅ Add new color
  const handleAddColor = (e?: React.FormEvent) => {
    if (e) {
      e.preventDefault(); // Prevent form submission
    }
    
    if (!colorName.trim() || !/^#[0-9A-Fa-f]{6}$/.test(colorHex)) return;

    const newColor: ColorVariant = {
      color_id: `color-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      color_name: colorName.trim(),
      color_hex: colorHex,
      inventory: 0,
      images: { previews: [], files: [] },
    };

    onVariantChange([...variants, newColor]);
    setColorName("");
    setColorHex("#3b82f6");
    setShowColorForm(false);
  };

  // ✅ Handle Enter key in input fields
  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault(); // Prevent form submission
      handleAddColor();
    }
  };

  const handleRemoveColor = (id: string) =>
    onVariantChange(variants.filter((v) => v.color_id !== id));

  const updateVariant = (
    id: string,
    field: keyof ColorVariant,
    value: any
  ) => {
    onVariantChange(
      variants.map((v) => (v.color_id === id ? { ...v, [field]: value } : v))
    );
  };

  // ✅ Upload images (object URLs)
  const handleColorImageUpload = (id: string, files: FileList) => {
    const validFiles = Array.from(files).filter(
      (f) =>
        ["image/jpeg", "image/png", "image/gif", "image/webp"].includes(
          f.type
        ) && f.size <= 5 * 1024 * 1024
    );

    const newPreviews = validFiles.map((f) => URL.createObjectURL(f));
    const variant = variants.find((v) => v.color_id === id);
    if (!variant) return;

    updateVariant(id, "images", {
      previews: [...variant.images.previews, ...newPreviews],
      files: [...variant.images.files, ...validFiles],
    });
  };

  // ✅ Reorder images
  const handleReorder = (id: string, from: number, to: number) => {
    const variant = variants.find((v) => v.color_id === id);
    if (!variant) return;

    const newPreviews = [...variant.images.previews];
    const newFiles = [...variant.images.files];
    const [movedPreview] = newPreviews.splice(from, 1);
    const [movedFile] = newFiles.splice(from, 1);
    newPreviews.splice(to, 0, movedPreview);
    newFiles.splice(to, 0, movedFile);

    updateVariant(id, "images", { previews: newPreviews, files: newFiles });
  };

  // ✅ Remove image
  const removeColorImage = (id: string, idx: number) => {
    const variant = variants.find((v) => v.color_id === id);
    if (!variant) return;

    updateVariant(id, "images", {
      previews: variant.images.previews.filter((_, i) => i !== idx),
      files: variant.images.files.filter((_, i) => i !== idx),
    });
  };

  // ✅ Set as main image
  const handleSetMain = (id: string, idx: number) => {
    const variant = variants.find((v) => v.color_id === id);
    if (!variant || idx === 0) return;

    const newPreviews = [...variant.images.previews];
    const newFiles = [...variant.images.files];
    const [mainPreview] = newPreviews.splice(idx, 1);
    const [mainFile] = newFiles.splice(idx, 1);
    newPreviews.unshift(mainPreview);
    newFiles.unshift(mainFile);

    updateVariant(id, "images", { previews: newPreviews, files: newFiles });
  };

  // ✅ Clean up Object URLs
  useEffect(() => {
    return () => {
      variants.forEach((variant) => {
        variant.images.previews.forEach((url) => URL.revokeObjectURL(url));
      });
    };
  }, [variants]);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">🎨 Color Variants</CardTitle>
        <CardDescription>Add colors with inventory & images</CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Add Color */}
        <div className="flex justify-between items-center">
          <Label className="text-base font-medium">Product Colors</Label>
          <Button 
            type="button" // ✅ ADD THIS - prevents form submission
            onClick={() => setShowColorForm(!showColorForm)}
          >
            <Plus className="w-4 h-4 mr-1" /> Add Color
          </Button>
        </div>

        {showColorForm && (
          <div className="p-4 border rounded-lg bg-muted/5 space-y-4">
            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <Label>Color Name *</Label>
                <Input
                  placeholder="e.g. Forest Green"
                  value={colorName}
                  onChange={(e) => setColorName(e.target.value)}
                  onKeyPress={handleKeyPress} // ✅ Prevent Enter key submission
                  required
                />
              </div>
              <div>
                <Label>Color Value *</Label>
                <div className="flex gap-2">
                  <Input
                    type="color"
                    value={colorHex}
                    onChange={(e) => setColorHex(e.target.value)}
                    className="w-16 p-1 h-10"
                  />
                  <Input
                    value={colorHex}
                    onChange={(e) => setColorHex(e.target.value)}
                    onKeyPress={handleKeyPress} // ✅ Prevent Enter key submission
                    pattern="^#[0-9A-Fa-f]{6}$"
                    required
                  />
                </div>
              </div>
            </div>
            <div className="flex gap-2">
              <Button 
                type="button" // ✅ Use button type instead of submit
                onClick={handleAddColor}
                disabled={!colorName.trim()}
              >
                <Plus className="w-4 h-4 mr-1" /> Add Variant
              </Button>
              <Button 
                type="button" // ✅ ADD THIS
                variant="outline" 
                onClick={() => setShowColorForm(false)}
              >
                Cancel
              </Button>
            </div>
          </div>
        )}

        {/* Variants */}
        {variants.length > 0 ? (
          variants.map((variant) => (
            <div
              key={variant.color_id}
              className="p-4 border rounded-lg bg-muted/5 space-y-5"
            >
              <div className="flex justify-between items-center">
                <div className="flex items-center gap-3">
                  <div
                    className="w-10 h-10 rounded-full border shadow-sm"
                    style={{ backgroundColor: variant.color_hex }}
                  />
                  <div>
                    <h5 className="font-semibold text-lg">
                      {variant.color_name}
                    </h5>
                    <Badge variant="outline">{variant.color_hex}</Badge>
                  </div>
                </div>
                <Button
                  type="button" // ✅ ADD THIS
                  variant="ghost"
                  size="icon"
                  onClick={() => handleRemoveColor(variant.color_id)}
                >
                  <X className="w-4 h-4 text-destructive" />
                </Button>
              </div>

              {/* Inventory */}
              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <Label>Inventory Quantity *</Label>
                  <Input
                    type="number"
                    min="0"
                    value={variant.inventory}
                    onChange={(e) =>
                      updateVariant(
                        variant.color_id,
                        "inventory",
                        parseInt(e.target.value) || 0
                      )
                    }
                  />
                </div>
                <div>
                  <Label>Stock Status</Label>
                  <div
                    className={`px-3 py-2 rounded-lg text-sm font-medium ${
                      variant.inventory > 10
                        ? "bg-green-100 text-green-800"
                        : variant.inventory > 0
                        ? "bg-yellow-100 text-yellow-800"
                        : "bg-red-100 text-red-800"
                    }`}
                  >
                    {variant.inventory > 10
                      ? "In Stock"
                      : variant.inventory > 0
                      ? "Low Stock"
                      : "Out of Stock"}
                  </div>
                </div>
              </div>

              {/* Images */}
              <div className="space-y-3">
                <Label>Color Images</Label>
                <div className="flex flex-wrap gap-4">
                  {variant.images.previews.map((preview, idx) => (
                    <div
                      key={idx}
                      draggable
                      onDragStart={(e) => {
                        e.dataTransfer.setData("text/plain", idx.toString());
                        setDraggedIndex(idx);
                      }}
                      onDragOver={(e) => {
                        e.preventDefault();
                        setDragOverIndex(idx);
                      }}
                      onDrop={(e) => {
                        e.preventDefault();
                        const from = parseInt(
                          e.dataTransfer.getData("text/plain")
                        );
                        handleReorder(variant.color_id, from, idx);
                        setDraggedIndex(null);
                        setDragOverIndex(null);
                      }}
                      onDragEnd={() => {
                        setDraggedIndex(null);
                        setDragOverIndex(null);
                      }}
                      className={`relative group w-24 h-24 rounded-lg border-2 shadow-sm transition-all ${
                        draggedIndex === idx ? "opacity-50" : ""
                      } ${
                        dragOverIndex === idx ? "scale-105 border-primary" : ""
                      }`}
                      onClick={() => handleSetMain(variant.color_id, idx)}
                    >
                      <img
                        src={preview}
                        className="w-full h-full object-cover rounded-lg"
                        alt=""
                      />
                      <button
                        type="button" // ✅ ADD THIS
                        onClick={(e) => {
                          e.stopPropagation();
                          removeColorImage(variant.color_id, idx);
                        }}
                        className="absolute -top-2 -right-2 bg-destructive text-white rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity"
                      >
                        <X className="w-3 h-3" />
                      </button>
                      {idx === 0 ? (
                        <div className="absolute bottom-1 left-1 bg-primary text-white text-xs px-2 py-1 rounded flex items-center gap-1">
                          <Star className="w-3 h-3 fill-current" /> Main
                        </div>
                      ) : (
                        <div className="absolute bottom-1 left-1 bg-background/80 text-xs px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity">
                          Set Main
                        </div>
                      )}
                    </div>
                  ))}

                  {/* Upload Box */}
                  <label className="cursor-pointer">
                    <div
                      className={`w-24 h-24 border-2 border-dashed rounded-lg flex flex-col items-center justify-center transition-colors ${
                        isDragOver
                          ? "border-primary bg-primary/10 text-primary"
                          : "border-muted-foreground/25 hover:border-muted-foreground/50 text-muted-foreground"
                      }`}
                      onDragOver={(e) => {
                        e.preventDefault();
                        setIsDragOver(true);
                      }}
                      onDragLeave={(e) => {
                        e.preventDefault();
                        setIsDragOver(false);
                      }}
                      onDrop={(e) => {
                        e.preventDefault();
                        setIsDragOver(false);
                        handleColorImageUpload(
                          variant.color_id,
                          e.dataTransfer.files
                        );
                      }}
                    >
                      <Upload className="w-6 h-6 mb-1" />
                      <span className="text-xs text-center">
                        Upload Images
                      </span>
                    </div>
                    <Input
                      type="file"
                      name={`colorImages[${variant.color_hex}]`}
                      multiple
                      accept="image/jpeg,image/png,image/gif,image/webp"
                      className="hidden"
                      onChange={(e) =>
                        e.target.files &&
                        handleColorImageUpload(variant.color_id, e.target.files)
                      }
                    />
                  </label>
                </div>
              </div>
            </div>
          ))
        ) : (
          <div className="text-center py-8 border-2 border-dashed rounded-lg">
            <Palette className="w-12 h-12 text-muted-foreground mx-auto mb-3" />
            <p className="text-muted-foreground">No colors added yet</p>
            <p className="text-sm text-muted-foreground">
              Add your first color variant to get started
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}