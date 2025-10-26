// app/admin/products/add/page.tsx
"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Upload, Plus, X } from "lucide-react";

// Dynamic imports for Tiptap to avoid SSR issues
import dynamic from "next/dynamic";

// Dynamically import Tiptap editor with no SSR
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

const categories = [
  "T-shirts",
  "Shoes",
  "Accessories",
  "Bags",
  "Dresses",
] as const;
const colors = [
  "blue",
  "green",
  "red",
  "black",
  "white",
] as const;
const sizes = ["XS", "S", "M", "L", "XL", "XXL"] as const;

const formSchema = z.object({
  base_name: z.string().min(1, "Product name is required"),
  sku: z.string().min(1, "SKU is required"),
  handle: z.string().min(1, "Handle is required"),
  category: z.string().min(1, "Category is required"),
  base_price: z.coerce.number().min(0, "Price must be 0 or greater"),
  sale_price: z.coerce.number().min(0).optional(),
  description: z.string().min(1, "Description is required"),
  sizes: z.array(z.string()),
  colors: z.array(z.string()),
  inventory: z.coerce.number().min(0, "Inventory must be 0 or greater"),
  is_featured: z.boolean().default(false),
  is_active: z.boolean().default(true),
});

type FormValues = z.infer<typeof formSchema>;

// Color Image Upload Component
const ColorImageUpload = ({
  color,
  previews,
  onUpload,
  onRemove,
}: {
  color: string;
  previews: string[];
  onUpload: (files: FileList) => void;
  onRemove: (index: number) => void;
}) => {
  return (
    <div className="space-y-3 p-4 border rounded-lg bg-muted/50 w-full">
      <div className="flex items-center gap-2 mb-2">
        <span
          className="w-4 h-4 rounded-full border border-gray-300"
          style={{ backgroundColor: color }}
        />
        <label className="text-sm font-medium capitalize">{color} Images</label>
      </div>

      <div className="flex flex-wrap gap-4">
        {/* Image Previews */}
        {previews.map((preview, index) => (
          <div key={index} className="relative group">
            <img
              src={preview}
              alt={`${color} preview ${index + 1}`}
              className="w-20 h-20 object-cover rounded-lg border shadow-sm"
            />
            <button
              type="button"
              onClick={() => onRemove(index)}
              className="absolute -top-2 -right-2 bg-destructive text-destructive-foreground rounded-full p-1 hover:bg-destructive/90 transition-colors"
            >
              <X className="h-3 w-3" />
            </button>
          </div>
        ))}

        {/* Upload Button */}
        <label className="cursor-pointer">
          <div className="w-20 h-20 border-2 border-dashed border-muted-foreground/25 rounded-lg flex flex-col items-center justify-center hover:border-muted-foreground/50 transition-colors group">
            <Upload className="h-6 w-6 text-muted-foreground mb-1" />
            <span className="text-xs text-muted-foreground text-center px-1">
              Upload
            </span>
          </div>
          <Input
            type="file"
            multiple
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              if (e.target.files) {
                onUpload(e.target.files);
              }
            }}
          />
        </label>
      </div>

      {previews.length > 0 && (
        <p className="text-xs text-muted-foreground">
          {previews.length} image{previews.length !== 1 ? "s" : ""} uploaded for{" "}
          {color}
        </p>
      )}
    </div>
  );
};

export default function AddProductPage() {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [colorImages, setColorImages] = useState<
    Record<string, { previews: string[]; files: File[] }>
  >({});

  // Initialize form
  const {
    register,
    handleSubmit,
    formState: { errors },
    watch,
    setValue,
    getValues,
  } = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      base_name: "",
      sku: "",
      handle: "",
      category: "",
      base_price: 0,
      sale_price: 0,
      description: "",
      sizes: [],
      colors: [],
      inventory: 0,
      is_featured: false,
      is_active: true,
    },
  });

  // Watch colors to show image upload sections
  const selectedColors = watch("colors") || [];
  const descriptionValue = watch("description");

  // Handle image upload for a specific color
  const handleColorImageUpload = (color: string, files: FileList) => {
    const newFiles = Array.from(files);
    const newPreviews: string[] = [];

    newFiles.forEach((file) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        if (e.target?.result) {
          newPreviews.push(e.target.result as string);

          // Update state when all images are processed
          if (newPreviews.length === newFiles.length) {
            setColorImages((prev) => ({
              ...prev,
              [color]: {
                previews: [...(prev[color]?.previews || []), ...newPreviews],
                files: [...(prev[color]?.files || []), ...newFiles],
              },
            }));
          }
        }
      };
      reader.readAsDataURL(file);
    });
  };

  // Remove image from a specific color
  const removeColorImage = (color: string, index: number) => {
    setColorImages((prev) => ({
      ...prev,
      [color]: {
        previews: prev[color]?.previews?.filter((_, i) => i !== index) || [],
        files: prev[color]?.files?.filter((_, i) => i !== index) || [],
      },
    }));
  };

  // Handle size selection
  const handleSizeChange = (size: string, checked: boolean) => {
    const currentSizes = getValues("sizes") || [];
    if (checked) {
      setValue("sizes", [...currentSizes, size]);
    } else {
      setValue(
        "sizes",
        currentSizes.filter((s) => s !== size)
      );
    }
  };

  // Handle color selection
  const handleColorChange = (color: string, checked: boolean) => {
    const currentColors = getValues("colors") || [];
    if (checked) {
      setValue("colors", [...currentColors, color]);
    } else {
      setValue(
        "colors",
        currentColors.filter((c) => c !== color)
      );

      // Remove color images when color is deselected
      setColorImages((prev) => {
        const newColorImages = { ...prev };
        delete newColorImages[color];
        return newColorImages;
      });
    }
  };

  const onSubmit = async (data: FormValues) => {
    setIsSubmitting(true);
    try {
      console.log("Form data:", data);
      console.log("Color images:", colorImages);

      // Prepare form data for API call
      const formData = new FormData();

      // Append text fields
      Object.entries(data).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
          if (Array.isArray(value)) {
            value.forEach((item) => formData.append(key, item));
          } else if (typeof value === "boolean") {
            formData.append(key, value.toString());
          } else {
            formData.append(key, value.toString());
          }
        }
      });

      // Append color images
      Object.entries(colorImages).forEach(([color, imageData]) => {
        imageData.files.forEach((file, index) => {
          formData.append(`images[${color}][${index}]`, file);
        });
      });

      // Simulate API call
      console.log("Submitting form data...");
      await new Promise((resolve) => setTimeout(resolve, 2000));

      console.log("Product created successfully!");

      // Redirect to products list
      router.push("/admin/products");
    } catch (error) {
      console.error("Error creating product:", error);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="container mx-auto py-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-4">
          <Link
            href="/admin/products"
            className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Products
          </Link>
          <div>
            <h1 className="text-3xl font-bold tracking-tight">
              Add New Product
            </h1>
            <p className="text-muted-foreground">
              Create a new product for your store
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Form */}
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Product Information</CardTitle>
              <CardDescription>
                Enter the basic details about your product
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
                {/* Basic Information */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label htmlFor="base_name" className="text-sm font-medium">
                      Product Name *
                    </label>
                    <Input
                      id="base_name"
                      placeholder="Enter product name"
                      {...register("base_name")}
                    />
                    {errors.base_name && (
                      <p className="text-sm text-destructive">
                        {errors.base_name.message}
                      </p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <label htmlFor="sku" className="text-sm font-medium">
                      SKU *
                    </label>
                    <Input
                      id="sku"
                      placeholder="Enter SKU"
                      {...register("sku")}
                    />
                    {errors.sku && (
                      <p className="text-sm text-destructive">
                        {errors.sku.message}
                      </p>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label htmlFor="handle" className="text-sm font-medium">
                      Handle *
                    </label>
                    <Input
                      id="handle"
                      placeholder="product-handle"
                      {...register("handle")}
                    />
                    {errors.handle && (
                      <p className="text-sm text-destructive">
                        {errors.handle.message}
                      </p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <label htmlFor="category" className="text-sm font-medium">
                      Category *
                    </label>
                    <Select
                      onValueChange={(value) => setValue("category", value)}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select a category" />
                      </SelectTrigger>
                      <SelectContent>
                        {categories.map((cat) => (
                          <SelectItem key={cat} value={cat}>
                            {cat}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {errors.category && (
                      <p className="text-sm text-destructive">
                        {errors.category.message}
                      </p>
                    )}
                  </div>
                </div>

                {/* Pricing & Inventory */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div className="space-y-2">
                    <label htmlFor="base_price" className="text-sm font-medium">
                      Base Price *
                    </label>
                    <Input
                      id="base_price"
                      type="number"
                      step="0.01"
                      placeholder="0.00"
                      {...register("base_price", { valueAsNumber: true })}
                    />
                    {errors.base_price && (
                      <p className="text-sm text-destructive">
                        {errors.base_price.message}
                      </p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <label htmlFor="sale_price" className="text-sm font-medium">
                      Sale Price
                    </label>
                    <Input
                      id="sale_price"
                      type="number"
                      step="0.01"
                      placeholder="0.00"
                      {...register("sale_price", { valueAsNumber: true })}
                    />
                    {errors.sale_price && (
                      <p className="text-sm text-destructive">
                        {errors.sale_price.message}
                      </p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <label htmlFor="inventory" className="text-sm font-medium">
                      Inventory *
                    </label>
                    <Input
                      id="inventory"
                      type="number"
                      placeholder="0"
                      {...register("inventory", { valueAsNumber: true })}
                    />
                    {errors.inventory && (
                      <p className="text-sm text-destructive">
                        {errors.inventory.message}
                      </p>
                    )}
                  </div>
                </div>

                {/* Tiptap Rich Text Editor for Description */}
                <div className="space-y-2">
                  <label className="text-sm font-medium">Description *</label>
                  <TiptapEditor
                    value={descriptionValue}
                    onChange={(value) => setValue("description", value)}
                  />
                  {errors.description && (
                    <p className="text-sm text-destructive">
                      {errors.description.message}
                    </p>
                  )}
                </div>

                {/* Sizes */}
                <div className="space-y-2">
                  <label className="text-sm font-medium">Sizes</label>
                  <div className="grid grid-cols-3 md:grid-cols-6 gap-3">
                    {sizes.map((size) => (
                      <div key={size} className="flex items-center space-x-2">
                        <Checkbox
                          id={`size-${size}`}
                          checked={getValues("sizes")?.includes(size)}
                          onCheckedChange={(checked) =>
                            handleSizeChange(size, !!checked)
                          }
                        />
                        <label
                          htmlFor={`size-${size}`}
                          className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                        >
                          {size}
                        </label>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Submit Buttons */}
                <div className="flex gap-4 pt-6">
                  <Button
                    type="submit"
                    disabled={isSubmitting}
                    className="min-w-32"
                  >
                    {isSubmitting ? (
                      <>
                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-current mr-2" />
                        Creating...
                      </>
                    ) : (
                      <>
                        <Plus className="h-4 w-4 mr-2" />
                        Create Product
                      </>
                    )}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => router.push("/admin/products")}
                  >
                    Cancel
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Status</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center space-x-2">
                <Checkbox id="is_active" {...register("is_active")} />
                <label
                  htmlFor="is_active"
                  className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                >
                  Active
                </label>
              </div>
              <p className="text-sm text-muted-foreground">
                Product will be visible in store
              </p>

              <div className="flex items-center space-x-2">
                <Checkbox id="is_featured" {...register("is_featured")} />
                <label
                  htmlFor="is_featured"
                  className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                >
                  Featured
                </label>
              </div>
              <p className="text-sm text-muted-foreground">
                Show this product as featured
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base sm:text-lg">
                Available Colors
              </CardTitle>
            </CardHeader>
            <CardContent>
              {/* Colors Selection with Image Upload */}
              <div className="space-y-4">
                <p className="text-xs sm:text-sm text-muted-foreground">
                  Select colors and upload images for each color variant
                </p>

                {/* Color Selection Checkboxes */}
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-2 lg:grid-cols-3 gap-2 sm:gap-3 mb-4 sm:mb-6">
                  {colors.map((color) => (
                    <div key={color} className="flex items-center space-x-2">
                      <Checkbox
                        id={`color-${color}`}
                        checked={selectedColors.includes(color)}
                        onCheckedChange={(checked) =>
                          handleColorChange(color, !!checked)
                        }
                      />
                      <label
                        htmlFor={`color-${color}`}
                        className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 capitalize flex items-center gap-2"
                      >
                        <span
                          className="w-4 h-4 rounded-full border border-gray-300"
                          style={{ backgroundColor: color }}
                        />
                        {color}
                      </label>
                    </div>
                  ))}
                </div>

                {/* Color-Specific Image Upload Sections */}
                {selectedColors.length > 0 && (
                  <div className="space-y-4">
                    <h4 className="text-sm font-medium">
                      Upload Images for Each Color
                    </h4>
                    {selectedColors.map((color) => (
                      <ColorImageUpload
                        key={color}
                        color={color}
                        previews={colorImages[color]?.previews || []}
                        onUpload={(files) =>
                          handleColorImageUpload(color, files)
                        }
                        onRemove={(index) => removeColorImage(color, index)}
                      />
                    ))}
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
