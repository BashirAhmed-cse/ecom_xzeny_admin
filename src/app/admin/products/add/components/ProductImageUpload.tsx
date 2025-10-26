"use client";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Upload, X, GripVertical, Star } from "lucide-react";
import { useState } from "react";

interface ProductImageUploadProps {
  previews: string[];
  onUpload: (files: FileList) => void;
  onRemove: (index: number) => void;
  onReorder: (fromIndex: number, toIndex: number) => void;
  onSetMain: (index: number) => void;
  onThemeColorChange?: (color: string) => void;
  onThemeNameChange?: (name: string) => void; // ✅ new prop
}

export function ProductImageUpload({
  previews,
  onUpload,
  onRemove,
  onReorder,
  onSetMain,
  onThemeColorChange,
  onThemeNameChange,
}: ProductImageUploadProps) {
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);
  const [isDragOver, setIsDragOver] = useState(false);
  const [themeColor, setThemeColor] = useState("#ffffff");
  const [themeName, setThemeName] = useState(""); // ✅ new state

  // ✅ Handle theme color input
  const handleThemeColorChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const color = e.target.value;
    setThemeColor(color);
    onThemeColorChange?.(color);
  };

  // ✅ Handle theme name input
  const handleThemeNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const name = e.target.value;
    setThemeName(name);
    onThemeNameChange?.(name);
  };

  // Drag/drop handlers
  const handleDragStart = (e: React.DragEvent, index: number) => {
    e.dataTransfer.setData("text/plain", index.toString());
    setDraggedIndex(index);
    e.currentTarget.classList.add("opacity-50");
  };
  const handleDragOver = (e: React.DragEvent, index: number) => {
    e.preventDefault();
    setDragOverIndex(index);
  };
  const handleDragLeave = () => setDragOverIndex(null);
  const handleDrop = (e: React.DragEvent, dropIndex: number) => {
    e.preventDefault();
    const dragIndex = parseInt(e.dataTransfer.getData("text/plain"));
    if (dragIndex !== dropIndex) onReorder(dragIndex, dropIndex);
    setDraggedIndex(null);
    setDragOverIndex(null);
  };
  const handleDragEnd = (e: React.DragEvent) => {
    setDraggedIndex(null);
    setDragOverIndex(null);
    e.currentTarget.classList.remove("opacity-50");
  };
  const handleDragOverUpload = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(true);
  };
  const handleDragLeaveUpload = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
  };
  const handleDropUpload = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    const files = e.dataTransfer.files;
    if (files && files.length > 0) onUpload(files);
  };
  const handleSetMain = (index: number) => {
    if (index !== 0) onSetMain(index);
  };

  return (
    <div className="space-y-6">
      {/* 🎨 Theme Section */}
      <div className="p-4 border rounded-lg space-y-4 bg-muted/5">
        <Label className="block text-sm font-medium">Theme Settings</Label>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* ✅ Theme Name */}
          <div className="space-y-2">
            <Label className="text-sm font-medium">Theme Name</Label>
            <Input
              type="text"
              placeholder="e.g., Ocean Blue, Elegant Black"
              value={themeName}
              onChange={handleThemeNameChange}
            />
          </div>

          {/* ✅ Theme Color */}
          <div className="space-y-2">
            <Label className="text-sm font-medium">Theme Color</Label>
            <div className="flex items-center gap-3">
              <Input
                type="color"
                value={themeColor}
                onChange={handleThemeColorChange}
                className="w-12 h-12 p-1 cursor-pointer"
              />
              <Input
                type="text"
                value={themeColor}
                onChange={handleThemeColorChange}
                placeholder="#000000"
                className="flex-1"
              />
            </div>
          </div>
        </div>

        <p className="text-xs text-muted-foreground">
          Pick a theme color and name for your store’s look.
        </p>
      </div>

      {/* 🖼️ Product Image Upload */}
      <div className="space-y-4">
        <Label className="block text-sm font-medium mb-2">Product Images *</Label>
        <p className="text-sm text-muted-foreground mb-4">
          Upload main product images. The first image will be used as the primary
          image. Drag to reorder or click to set as main.
        </p>

        <div className="flex flex-wrap gap-4">
          {previews.map((preview, index) => (
            <div
              key={index}
              draggable
              onDragStart={(e) => handleDragStart(e, index)}
              onDragOver={(e) => handleDragOver(e, index)}
              onDragLeave={handleDragLeave}
              onDrop={(e) => handleDrop(e, index)}
              onDragEnd={handleDragEnd}
              className={`relative group transition-all duration-200 ${
                draggedIndex === index ? "opacity-50" : ""
              } ${dragOverIndex === index ? "scale-105" : ""}`}
            >
              <div className="absolute -left-2 -top-2 bg-muted rounded-full p-1 cursor-grab active:cursor-grabbing opacity-0 group-hover:opacity-100 transition-opacity z-10">
                <GripVertical className="h-3 w-3 text-muted-foreground" />
              </div>

              <div
                className={`relative w-24 h-24 rounded-lg border-2 shadow-sm transition-all cursor-pointer
                  ${
                    dragOverIndex === index
                      ? "border-primary bg-primary/5"
                      : "border-transparent"
                  }
                  ${
                    index === 0
                      ? "ring-2 ring-primary ring-offset-2"
                      : "hover:border-muted-foreground/50"
                  }`}
                onClick={() => handleSetMain(index)}
              >
                <img
                  src={preview}
                  alt={`Product preview ${index + 1}`}
                  className="w-full h-full object-cover rounded-lg"
                />

                {/* ❌ Remove Button */}
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onRemove(index);
                  }}
                  className="absolute -top-2 -right-2 bg-destructive text-destructive-foreground rounded-full p-1 hover:bg-destructive/90 transition-colors opacity-0 group-hover:opacity-100 z-10"
                >
                  <X className="h-3 w-3" />
                </button>

                {/* ⭐ Main Image Badge */}
                {index === 0 ? (
                  <div className="absolute bottom-1 left-1 bg-primary text-primary-foreground text-xs px-2 py-1 rounded flex items-center gap-1">
                    <Star className="h-3 w-3 fill-current" />
                    Main
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleSetMain(index);
                    }}
                    className="absolute bottom-1 left-1 bg-background/80 text-foreground text-xs px-2 py-1 rounded hover:bg-primary hover:text-primary-foreground transition-colors opacity-0 group-hover:opacity-100"
                  >
                    Set Main
                  </button>
                )}

                {/* Image index */}
                <div className="absolute top-1 right-1 bg-black/70 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
                  {index + 1}
                </div>
              </div>
            </div>
          ))}

          {/* Upload Box */}
          <label className="cursor-pointer">
            <div
              className={`w-24 h-24 border-2 border-dashed rounded-lg flex flex-col items-center justify-center transition-colors group
                ${
                  isDragOver
                    ? "border-primary bg-primary/10 text-primary"
                    : "border-muted-foreground/25 hover:border-muted-foreground/50 text-muted-foreground"
                }`}
              onDragOver={handleDragOverUpload}
              onDragLeave={handleDragLeaveUpload}
              onDrop={handleDropUpload}
            >
              {isDragOver ? (
                <>
                  <Upload className="h-8 w-8 mb-2 animate-bounce" />
                  <span className="text-sm text-center px-1">Drop to upload</span>
                </>
              ) : (
                <>
                  <Upload className="h-8 w-8 mb-2" />
                  <span className="text-sm text-center px-1">Upload Images</span>
                  <span className="text-xs mt-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    or drag & drop
                  </span>
                </>
              )}
            </div>
            <Input
              type="file"
              multiple
              accept="image/jpeg,image/png,image/gif,image/webp"
              className="hidden"
              onChange={(e) => e.target.files && onUpload(e.target.files)}
            />
          </label>
        </div>
      </div>
    </div>
  );
}
