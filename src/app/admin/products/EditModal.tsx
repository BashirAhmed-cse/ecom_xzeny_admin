
"use client";
import { useState, useEffect, useCallback } from "react";
import {
  Eye,
  Edit,
  Trash2,
  Tag,
  Zap,
  Truck,
  MoreVertical,
  Search,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  X,
  Save,
  Upload,
  Image as ImageIcon,
  Plus,
  Minus,
  Globe,
} from "lucide-react";
import Swal from "sweetalert2";
import  Product  from "./types/Product";
import dynamic from "next/dynamic";

interface EditModalProps {
  product: Product;
  isOpen: boolean;
  onClose: () => void;
  onSave: (updatedProduct: Product) => void;
  categories: string[];
}

// Dynamically import Tiptap editor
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

const API_URL = process.env.NEXT_PUBLIC_API_URL;

const getImageUrl = (path: string) => {
  if (!path) return "/no-image.png";
  if (path.startsWith("http")) return path;
  if (path.startsWith("/")) return `${API_URL}${path}`;
  return `${API_URL}/${path}`;
};

export default function EditModal({ product, isOpen, onClose, onSave, categories }: EditModalProps) {
  const [formData, setFormData] = useState<Product>(product);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState("basic");
  const [newImage, setNewImage] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [changedFields, setChangedFields] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (isOpen) {
      const productWithDefaults = {
        ...product,
        theme: product.theme || { color: product.theme_color || "#000000", name: product.theme_name || "Default" },
        seo: product.seo || { 
          title: product.meta_title || "", 
          description: product.meta_description || "", 
          keywords: product.meta_keywords || "" 
        },
        variants: product.variants || [],
        images: product.images || [],
        sizes: product.sizes || [],
        translations: product.translations || [],
        faqs: product.faqs || [],
        category: product.category || { id: product.category_id || 0, name: product.category_name || "Uncategorized" },
      };
      setFormData(productWithDefaults);
      setImagePreview(null);
      setNewImage(null);
      setChangedFields(new Set());
    }
  }, [product, isOpen]);

  const validateForm = useCallback((): string[] => {
    const errors: string[] = [];
    if (!formData.base_name.trim()) errors.push("Product name is required");
    if (!formData.sku.trim()) errors.push("SKU is required");
    if (!formData.handle.trim()) errors.push("Handle is required");
    if (!formData.category.name) errors.push("Category is required");
    if (!formData.base_price || isNaN(parseFloat(formData.base_price)) || parseFloat(formData.base_price) < 0) {
      errors.push("Base price must be a valid number");
    }
    if (formData.sale_price && (isNaN(parseFloat(formData.sale_price)) || parseFloat(formData.sale_price) < 0)) {
      errors.push("Sale price must be a valid number");
    }
    return errors;
  }, [formData]);

  const handleInputChange = useCallback((field: keyof Product, value: any) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
    setChangedFields(prev => new Set(prev).add(field));
  }, []);

  const handleNestedChange = useCallback((parent: string, field: string, value: any) => {
    setFormData(prev => ({
      ...prev,
      [parent]: {
        ...prev[parent as keyof Product],
        [field]: value
      }
    }));
    setChangedFields(prev => new Set(prev).add(`${parent}.${field}`));
  }, []);

  const handleTranslationChange = useCallback((languageId: number, field: string, value: string) => {
    setFormData(prev => ({
      ...prev,
      translations: prev.translations.map(trans => 
        trans.language_id === languageId ? { ...trans, [field]: value } : trans
      )
    }));
    setChangedFields(prev => new Set(prev).add(`translations.${languageId}.${field}`));
  }, []);

  const handleVariantChange = useCallback((variantId: number, field: string, value: any) => {
    setFormData(prev => ({
      ...prev,
      variants: prev.variants.map(variant =>
        variant.variant_id === variantId ? { ...variant, [field]: value } : variant
      )
    }));
    setChangedFields(prev => new Set(prev).add(`variants.${variantId}.${field}`));
  }, []);

  const handleSwatchChange = useCallback((variantId: number, field: string, value: any) => {
    setFormData(prev => ({
      ...prev,
      variants: prev.variants.map(variant =>
        variant.variant_id === variantId
          ? { ...variant, swatch: { ...variant.swatch, [field]: value } }
          : variant
      )
    }));
    setChangedFields(prev => new Set(prev).add(`variants.${variantId}.swatch.${field}`));
  }, []);

  const handleSizeChange = useCallback((sizeId: number, field: string, value: any) => {
    setFormData(prev => ({
      ...prev,
      sizes: prev.sizes.map(size =>
        size.size_id === sizeId ? { ...size, [field]: value } : size
      )
    }));
    setChangedFields(prev => new Set(prev).add(`sizes.${sizeId}.${field}`));
  }, []);

  const handleImageUpload = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 10 * 1024 * 1024) {
        Swal.fire({
          title: "Error",
          text: "Image size exceeds 10MB limit",
          icon: "error",
          background: document.documentElement.classList.contains('dark') ? '#1f2937' : '#ffffff',
          color: document.documentElement.classList.contains('dark') ? '#ffffff' : '#000000',
        });
        return;
      }
      setNewImage(file);
      const reader = new FileReader();
      reader.onload = (e) => {
        setImagePreview(e.target?.result as string);
      };
      reader.readAsDataURL(file);
      setChangedFields(prev => new Set(prev).add('images'));
    }
  }, []);

  const setPrimaryImage = useCallback((imageId: number) => {
    setFormData(prev => ({
      ...prev,
      images: prev.images.map(img => ({
        ...img,
        is_primary: img.image_id === imageId ? 1 : 0
      }))
    }));
    setChangedFields(prev => new Set(prev).add('images'));
  }, []);

  const removeImage = useCallback((imageId: number) => {
    setFormData(prev => ({
      ...prev,
      images: prev.images.filter(img => img.image_id !== imageId)
    }));
    setChangedFields(prev => new Set(prev).add('images'));
  }, []);

  const addVariant = useCallback(() => {
    const newVariant = {
      variant_id: Date.now(),
      sku: `${formData.sku}-NEW-${formData.variants.length + 1}`,
      color: "New Color",
      size: null,
      stock_quantity: 0,
      price_modifier: "0.00",
      material: null,
      inventory: { on_hand: 0, reserved: 0 },
      swatch: { hex_code: "#000000", image_url: "", label: "New Color" }
    };
    setFormData(prev => ({
      ...prev,
      variants: [...prev.variants, newVariant]
    }));
    setChangedFields(prev => new Set(prev).add('variants'));
  }, [formData.sku, formData.variants.length]);

  const removeVariant = useCallback((variantId: number) => {
    setFormData(prev => ({
      ...prev,
      variants: prev.variants.filter(v => v.variant_id !== variantId)
    }));
    setChangedFields(prev => new Set(prev).add('variants'));
  }, []);

  const addSize = useCallback(() => {
    const newSize = {
      size_id: Date.now(),
      size_tbl_id: 0,
      size_lebel_text: "NEW",
      quantity: 0,
      translations: []
    };
    setFormData(prev => ({
      ...prev,
      sizes: [...prev.sizes, newSize]
    }));
    setChangedFields(prev => new Set(prev).add('sizes'));
  }, []);

  const removeSize = useCallback((sizeId: number) => {
    setFormData(prev => ({
      ...prev,
      sizes: prev.sizes.filter(s => s.size_id !== sizeId)
    }));
    setChangedFields(prev => new Set(prev).add('sizes'));
  }, []);

  const handleSwatchImageUpload = useCallback((variantId: number, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        Swal.fire({
          title: "Error",
          text: "Swatch image size exceeds 5MB limit",
          icon: "error",
          background: document.documentElement.classList.contains('dark') ? '#1f2937' : '#ffffff',
          color: document.documentElement.classList.contains('dark') ? '#ffffff' : '#000000',
        });
        return;
      }
      const mockUrl = `/uploads/swatch-${variantId}-${file.name}`;
      setFormData(prev => ({
        ...prev,
        variants: prev.variants.map(variant =>
          variant.variant_id === variantId 
            ? { 
                ...variant, 
                swatch: { 
                  ...variant.swatch, 
                  image_url: mockUrl 
                } 
              } 
            : variant
        )
      }));
      setChangedFields(prev => new Set(prev).add(`variants.${variantId}.swatch.image_url`));
      Swal.fire({
        title: "Swatch Image Uploaded!",
        text: "Swatch image has been updated",
        icon: "success",
        background: document.documentElement.classList.contains('dark') ? '#1f2937' : '#ffffff',
        color: document.documentElement.classList.contains('dark') ? '#ffffff' : '#000000',
        timer: 2000,
        showConfirmButton: false
      });
    }
  }, []);

  const handleAddVariantImage = useCallback((variantId: number) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.onchange = (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (file) {
        if (file.size > 10 * 1024 * 1024) {
          Swal.fire({
            title: "Error",
            text: "Variant image size exceeds 10MB limit",
            icon: "error",
            background: document.documentElement.classList.contains('dark') ? '#1f2937' : '#ffffff',
            color: document.documentElement.classList.contains('dark') ? '#ffffff' : '#000000',
          });
          return;
        }
        const reader = new FileReader();
        reader.onload = () => {
          const newImage = {
            image_id: Date.now(),
            image_url: URL.createObjectURL(file),
            alt_text: `Variant ${variantId} image`,
            is_primary: 0,
            variant_id: variantId,
          };
          setFormData(prev => ({
            ...prev,
            images: [...prev.images, newImage]
          }));
          setChangedFields(prev => new Set(prev).add('images'));
        };
        reader.readAsDataURL(file);
      }
    };
    input.click();
  }, []);

  const handleSubmit = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
    
    const errors = validateForm();
    if (errors.length > 0) {
      Swal.fire({
        title: "Validation Error",
        text: errors.join(", "),
        icon: "error",
        background: document.documentElement.classList.contains('dark') ? '#1f2937' : '#ffffff',
        color: document.documentElement.classList.contains('dark') ? '#ffffff' : '#000000',
      });
      return;
    }

    setLoading(true);
    try {
      // Construct submitData with only changed fields
      const submitData: Partial<Product> = {};

      changedFields.forEach(field => {
        if (field.includes('.')) {
          const [parent, key, subKey] = field.split('.');
          if (parent === 'theme') {
            submitData.theme = { ...formData.theme };
            if (key === 'color') submitData.theme_color = formData.theme.color;
            if (key === 'name') submitData.theme_name = formData.theme.name;
          } else if (parent === 'seo') {
            submitData.seo = { ...formData.seo };
            if (key === 'title') submitData.meta_title = formData.seo.title;
            if (key === 'description') submitData.meta_description = formData.seo.description;
            if (key === 'keywords') submitData.meta_keywords = formData.seo.keywords;
          } else if (parent === 'category') {
            submitData.category = { ...formData.category };
            if (key === 'id') submitData.category_id = formData.category.id;
            if (key === 'name') submitData.category_name = formData.category.name;
          } else if (parent === 'translations') {
            const languageId = parseInt(key);
            submitData.translations = formData.translations.map(trans =>
              trans.language_id === languageId ? { ...trans } : trans
            );
          } else if (parent === 'variants') {
            const variantId = parseInt(key);
            submitData.variants = formData.variants.map(variant =>
              variant.variant_id === variantId ? { ...variant } : variant
            );
            if (subKey && subKey.startsWith('swatch')) {
              const swatchField = subKey.split('.')[1];
              submitData.variants = submitData.variants.map(variant =>
                variant.variant_id === variantId
                  ? { ...variant, swatch: { ...variant.swatch, [swatchField]: variant.swatch[swatchField] } }
                  : variant
              );
            }
          } else if (parent === 'sizes') {
            const sizeId = parseInt(key);
            submitData.sizes = formData.sizes.map(size =>
              size.size_id === sizeId ? { ...size } : size
            );
          }
        } else {
          submitData[field as keyof Product] = formData[field as keyof Product];
        }
      });

      // Include images if newImage exists
      if (newImage) {
        submitData.images = formData.images;
      }

      const res = await fetch(`${API_URL}/api/products/${product.product_id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(submitData),
      });

      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.message || 'Failed to update product');
      }

      const updatedProduct = await res.json();
      onSave(updatedProduct);
      
      Swal.fire({
        title: "Success!",
        text: "Product updated successfully",
        icon: "success",
        background: document.documentElement.classList.contains('dark') ? '#1f2937' : '#ffffff',
        color: document.documentElement.classList.contains('dark') ? '#ffffff' : '#000000',
      });
      
      onClose();
    } catch (error: any) {
      console.error('Update error:', error);
      Swal.fire({
        title: "Error!",
        text: error.message || "Failed to update product",
        icon: "error",
        background: document.documentElement.classList.contains('dark') ? '#1f2937' : '#ffffff',
        color: document.documentElement.classList.contains('dark') ? '#ffffff' : '#000000',
      });
    } finally {
      setLoading(false);
    }
  }, [formData, validateForm, product.product_id, onSave, onClose, changedFields, newImage]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50" role="dialog" aria-labelledby="edit-modal-title">
      <div className="bg-white dark:bg-gray-800 rounded-2xl w-full max-w-6xl max-h-[95vh] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-gray-700">
          <div>
            <h2 id="edit-modal-title" className="text-xl font-bold text-gray-900 dark:text-white">
              Edit Product - {product.base_name}
            </h2>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
              ID: {product.product_id} • SKU: {product.sku} • Category: {product.category.name}
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
            aria-label="Close modal"
          >
            <X className="h-5 w-5 text-gray-500 dark:text-gray-400" />
          </button>
        </div>

        {/* Tabs */}
        <div className="border-b border-gray-200 dark:border-gray-700">
          <div className="flex overflow-x-auto">
            {[
              { id: "basic", label: "Basic Info", icon: <Edit className="h-4 w-4" /> },
              { id: "pricing", label: "Pricing", icon: <Tag className="h-4 w-4" /> },
              { id: "images", label: "Images", icon: <ImageIcon className="h-4 w-4" /> },
              { id: "variants", label: "Variants", icon: <Plus className="h-4 w-4" /> },
              { id: "sizes", label: "Sizes", icon: <Plus className="h-4 w-4" /> },
              { id: "seo", label: "SEO", icon: <Globe className="h-4 w-4" /> },
              { id: "translations", label: "Translations", icon: <Globe className="h-4 w-4" /> },
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 transition-colors whitespace-nowrap ${
                  activeTab === tab.id
                    ? "border-blue-500 text-blue-600 dark:text-blue-400"
                    : "border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300"
                }`}
                aria-selected={activeTab === tab.id}
                role="tab"
              >
                {tab.icon}
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="overflow-y-auto max-h-[60vh]">
          <div className="p-6">
            {/* Basic Info Tab */}
            {activeTab === "basic" && (
              <div className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Product Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={formData.base_name}
                      onChange={(e) => handleInputChange('base_name', e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      aria-required="true"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      SKU *
                    </label>
                    <input
                      type="text"
                      required
                      value={formData.sku}
                      onChange={(e) => handleInputChange('sku', e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      aria-required="true"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Category *
                    </label>
                    <select
                      value={formData.category.name}
                      onChange={(e) => handleNestedChange('category', 'name', e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      aria-required="true"
                    >
                      {categories.map(cat => (
                        <option key={cat} value={cat}>{cat}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Handle/Slug *
                    </label>
                    <input
                      type="text"
                      required
                      value={formData.handle}
                      onChange={(e) => handleInputChange('handle', e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      aria-required="true"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Description
                  </label>
                  <TiptapEditor
                    value={formData.base_description || ''}
                    onChange={(value) => handleInputChange('base_description', value)}
                  />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Theme
                    </label>
                    <div className="flex gap-3">
                      <input
                        type="color"
                        value={formData.theme.color}
                        onChange={(e) => handleNestedChange('theme', 'color', e.target.value)}
                        className="h-10 w-20 rounded border border-gray-300 dark:border-gray-600"
                        aria-label="Select theme color"
                      />
                      <input
                        type="text"
                        value={formData.theme.name}
                        onChange={(e) => handleNestedChange('theme', 'name', e.target.value)}
                        placeholder="Theme name"
                        className="flex-1 px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Status
                    </label>
                    <select
                      value={formData.isactive}
                      onChange={(e) => handleInputChange('isactive', e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      aria-label="Select product status"
                    >
                      <option value="Y">Active</option>
                      <option value="N">Inactive</option>
                    </select>
                  </div>
                </div>
              </div>
            )}

            {/* Pricing Tab */}
            {activeTab === "pricing" && (
              <div className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Base Price ($) *
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      required
                      value={formData.base_price}
                      onChange={(e) => handleInputChange('base_price', e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      aria-required="true"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Sale Price ($)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={formData.sale_price || ''}
                      onChange={(e) => handleInputChange('sale_price', e.target.value || null)}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Images Tab */}
            {activeTab === "images" && (
              <div className="space-y-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">
                    Upload New Image
                  </label>
                  <div className="border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg p-6 text-center">
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleImageUpload}
                      className="hidden"
                      id="image-upload"
                    />
                    <label
                      htmlFor="image-upload"
                      className="cursor-pointer flex flex-col items-center justify-center gap-2"
                    >
                      <Upload className="h-8 w-8 text-gray-400" />
                      <div>
                        <span className="text-sm font-medium text-blue-600 dark:text-blue-400">
                          Click to upload
                        </span>
                        <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                          PNG, JPG, WEBP up to 10MB
                        </p>
                      </div>
                    </label>
                  </div>
                  {imagePreview && (
                    <div className="mt-4">
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        Preview
                      </label>
                      <div className="relative inline-block">
                        <img
                          src={imagePreview}
                          alt="Preview"
                          className="h-32 w-32 object-cover rounded-lg border border-gray-300 dark:border-gray-600"
                        />
                      </div>
                    </div>
                  )}
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">
                    Existing Images ({formData.images.length})
                  </label>
                  <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
                    {formData.images.map(image => (
                      <div key={image.image_id} className="relative group">
                        <img
                          src={getImageUrl(image.image_url)}
                          alt={image.alt_text}
                          className="h-24 w-full object-cover rounded-lg border-2 border-gray-300 dark:border-gray-600 group-hover:border-blue-500 transition-colors"
                        />
                        <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-40 transition-all rounded-lg flex items-center justify-center gap-2 opacity-0 group-hover:opacity-100">
                          <button
                            type="button"
                            onClick={() => setPrimaryImage(image.image_id)}
                            className={`p-1 rounded ${
                              image.is_primary 
                                ? 'bg-green-500 text-white' 
                                : 'bg-white text-gray-700 hover:bg-gray-100'
                            }`}
                            title={image.is_primary ? 'Primary' : 'Set as primary'}
                            aria-label={image.is_primary ? 'Primary image' : 'Set as primary image'}
                          >
                            <ImageIcon className="h-3 w-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => removeImage(image.image_id)}
                            className="p-1 bg-red-500 text-white rounded hover:bg-red-600"
                            title="Remove image"
                            aria-label="Remove image"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </div>
                        {image.is_primary === 1 && (
                          <div className="absolute top-2 left-2 bg-green-500 text-white text-xs px-2 py-1 rounded">
                            Primary
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Variants Tab */}
            {activeTab === "variants" && (
              <div className="space-y-6">
                <div className="flex justify-between items-center">
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                    Product Variants ({formData.variants.length})
                  </label>
                  <button
                    type="button"
                    onClick={addVariant}
                    className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm"
                    aria-label="Add new variant"
                  >
                    <Plus className="h-4 w-4" />
                    Add Variant
                  </button>
                </div>
                <div className="space-y-4">
                  {formData.variants.map(variant => (
                    <div key={variant.variant_id} className="border border-gray-200 dark:border-gray-600 rounded-lg p-4">
                      <div className="flex justify-between items-start mb-4">
                        <h4 className="font-medium text-gray-900 dark:text-white">
                          {variant.sku}
                        </h4>
                        <button
                          type="button"
                          onClick={() => removeVariant(variant.variant_id)}
                          className="p-1 text-red-600 hover:text-red-700 dark:text-red-400 dark:hover:text-red-300"
                          aria-label="Remove variant"
                        >
                          <Minus className="h-4 w-4" />
                        </button>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                        <div>
                          <label className="block text-xs text-gray-500 dark:text-gray-400 mb-1">
                            SKU
                          </label>
                          <input
                            type="text"
                            value={variant.sku}
                            onChange={(e) => handleVariantChange(variant.variant_id, 'sku', e.target.value)}
                            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm"
                          />
                        </div>
                        <div>
                          <label className="block text-xs text-gray-500 dark:text-gray-400 mb-1">
                            Color
                          </label>
                          <input
                            type="text"
                            value={variant.color}
                            onChange={(e) => handleVariantChange(variant.variant_id, 'color', e.target.value)}
                            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm"
                          />
                        </div>
                       
                        <div>
                          <label className="block text-xs text-gray-500 dark:text-gray-400 mb-1">
                            Stock Quantity
                          </label>
                          <input
                            type="number"
                            min="0"
                            value={variant.stock_quantity}
                            onChange={(e) => handleVariantChange(variant.variant_id, 'stock_quantity', parseInt(e.target.value))}
                            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm"
                          />
                        </div>
                        
                        <div>
                          <label className="block text-xs text-gray-500 dark:text-gray-400 mb-1">
                            Material
                          </label>
                          <input
                            type="text"
                            value={variant.material || ''}
                            onChange={(e) => handleVariantChange(variant.variant_id, 'material', e.target.value || null)}
                            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm"
                            placeholder="Material"
                          />
                        </div>
                        <div>
                          <label className="block text-xs text-gray-500 dark:text-gray-400 mb-1">
                            Swatch Color
                          </label>
                          <input
                            type="color"
                            value={variant.swatch.hex_code}
                            onChange={(e) => handleSwatchChange(variant.variant_id, 'hex_code', e.target.value)}
                            className="h-10 w-20 rounded border border-gray-300 dark:border-gray-600"
                            aria-label="Select swatch color"
                          />
                        </div>
                        <div>
                          <label className="block text-xs text-gray-500 dark:text-gray-400 mb-1">
                            Swatch Label
                          </label>
                          <input
                            type="text"
                            value={variant.swatch.label}
                            onChange={(e) => handleSwatchChange(variant.variant_id, 'label', e.target.value)}
                            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm"
                          />
                        </div>
                        <div>
                          <label className="block text-xs text-gray-500 dark:text-gray-400 mb-1">
                            Swatch Image
                          </label>
                          <div className="flex items-center gap-2">
                            <input
                              type="file"
                              accept="image/*"
                              onChange={(e) => handleSwatchImageUpload(variant.variant_id, e)}
                              className="hidden"
                              id={`swatch-upload-${variant.variant_id}`}
                            />
                            <label
                              htmlFor={`swatch-upload-${variant.variant_id}`}
                              className="px-3 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 cursor-pointer text-sm"
                            >
                              Upload
                            </label>
                            {variant.swatch.image_url && (
                              <img
                                src={getImageUrl(variant.swatch.image_url)}
                                alt="Swatch"
                                className="h-8 w-8 object-cover rounded"
                              />
                            )}
                          </div>
                        </div>
                        <div>
                          <label className="block text-xs text-gray-500 dark:text-gray-400 mb-1">
                            Variant Image
                          </label>
                          <button
                            type="button"
                            onClick={() => handleAddVariantImage(variant.variant_id)}
                            className="px-3 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm"
                            aria-label="Add variant image"
                          >
                            Add Image
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Sizes Tab */}
            {activeTab === "sizes" && (
              <div className="space-y-6">
                <div className="flex justify-between items-center">
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                    Product Sizes ({formData.sizes.length})
                  </label>
                  <button
                    type="button"
                    onClick={addSize}
                    className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm"
                    aria-label="Add new size"
                  >
                    <Plus className="h-4 w-4" />
                    Add Size
                  </button>
                </div>
                <div className="space-y-4">
                  {formData.sizes.map(size => (
                    <div key={size.size_id} className="border border-gray-200 dark:border-gray-600 rounded-lg p-4">
                      <div className="flex justify-between items-start mb-4">
                        <h4 className="font-medium text-gray-900 dark:text-white">
                          {size.size_lebel_text}
                        </h4>
                        <button
                          type="button"
                          onClick={() => removeSize(size.size_id)}
                          className="p-1 text-red-600 hover:text-red-700 dark:text-red-400 dark:hover:text-red-300"
                          aria-label="Remove size"
                        >
                          <Minus className="h-4 w-4" />
                        </button>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs text-gray-500 dark:text-gray-400 mb-1">
                            Size Label
                          </label>
                          <input
                            type="text"
                            value={size.size_lebel_text}
                            onChange={(e) => handleSizeChange(size.size_id, 'size_lebel_text', e.target.value)}
                            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm"
                          />
                        </div>
                        <div>
                          <label className="block text-xs text-gray-500 dark:text-gray-400 mb-1">
                            Quantity
                          </label>
                          <input
                            type="number"
                            min="0"
                            value={size.quantity}
                            onChange={(e) => handleSizeChange(size.size_id, 'quantity', parseInt(e.target.value))}
                            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm"
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* SEO Tab */}
            {activeTab === "seo" && (
              <div className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Meta Title
                    </label>
                    <input
                      type="text"
                      value={formData.seo.title}
                      onChange={(e) => handleNestedChange('seo', 'title', e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Meta Keywords
                    </label>
                    <input
                      type="text"
                      value={formData.seo.keywords}
                      onChange={(e) => handleNestedChange('seo', 'keywords', e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      placeholder="e.g., product, category, tags"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Meta Description
                  </label>
                  <TiptapEditor
                    value={formData.seo.description || ''}
                    onChange={(value) => handleNestedChange('seo', 'description', value)}
                  />
                </div>
              </div>
            )}

            {/* Translations Tab */}
            {activeTab === "translations" && (
              <div className="space-y-6">
                <div className="flex justify-between items-center">
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                    Translations ({formData.translations.length})
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setFormData(prev => ({
                        ...prev,
                        translations: [
                          ...prev.translations,
                          {
                            translation_id: Date.now(),
                            language_id: prev.translations.length + 1,
                            name: '',
                            description: '',
                            meta_title: '',
                            meta_description: ''
                          }
                        ]
                      }));
                      setChangedFields(prev => new Set(prev).add('translations'));
                    }}
                    className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm"
                    aria-label="Add new translation"
                  >
                    <Plus className="h-4 w-4" />
                    Add Translation
                  </button>
                </div>
                <div className="space-y-4">
                  {formData.translations.map(translation => (
                    <div key={translation.translation_id} className="border border-gray-200 dark:border-gray-600 rounded-lg p-4">
                      <div className="flex justify-between items-start mb-4">
                        <h4 className="font-medium text-gray-900 dark:text-white">
                          Language ID: {translation.language_id}
                        </h4>
                        <button
                          type="button"
                          onClick={() => {
                            setFormData(prev => ({
                              ...prev,
                              translations: prev.translations.filter(t => t.translation_id !== translation.translation_id)
                            }));
                            setChangedFields(prev => new Set(prev).add('translations'));
                          }}
                          className="p-1 text-red-600 hover:text-red-700 dark:text-red-400 dark:hover:text-red-300"
                          aria-label="Remove translation"
                        >
                          <Minus className="h-4 w-4" />
                        </button>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs text-gray-500 dark:text-gray-400 mb-1">
                            Name
                          </label>
                          <input
                            type="text"
                            value={translation.name}
                            onChange={(e) => handleTranslationChange(translation.language_id, 'name', e.target.value)}
                            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm"
                          />
                        </div>
                        <div>
                          <label className="block text-xs text-gray-500 dark:text-gray-400 mb-1">
                            Description
                          </label>
                          <TiptapEditor
                            value={translation.description || ''}
                            onChange={(value) => handleTranslationChange(translation.language_id, 'description', value)}
                          />
                        </div>
                        <div>
                          <label className="block text-xs text-gray-500 dark:text-gray-400 mb-1">
                            Meta Title
                          </label>
                          <input
                            type="text"
                            value={translation.meta_title || ''}
                            onChange={(e) => handleTranslationChange(translation.language_id, 'meta_title', e.target.value)}
                            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm"
                          />
                        </div>
                        <div>
                          <label className="block text-xs text-gray-500 dark:text-gray-400 mb-1">
                            Meta Description
                          </label>
                          <TiptapEditor
                            value={translation.meta_description || ''}
                            onChange={(value) => handleTranslationChange(translation.language_id, 'meta_description', value)}
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="p-6 border-t border-gray-200 dark:border-gray-700 flex justify-end gap-3 bg-gray-50 dark:bg-gray-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-300 dark:hover:bg-gray-600 transition-colors"
              aria-label="Cancel"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className={`px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center gap-2 ${
                loading ? 'opacity-50 cursor-not-allowed' : ''
              }`}
              aria-label="Save changes"
            >
              <Save className="h-4 w-4" />
              {loading ? 'Saving...' : 'Save'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
