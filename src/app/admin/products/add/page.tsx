"use client";

import { useState, useEffect, useRef } from "react";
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
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Progress } from "@/components/ui/progress";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  Upload,
  Plus,
  X,
  Copy,
  CheckCheck,
  Search,
  Hash,
  Package,
  Palette,
  Ruler,
  Truck,
  Tag,
  Globe,
  Image,
  Settings,
  CheckCircle,
  AlertCircle,
  Info,
  HelpCircle,
} from "lucide-react";
import { toast, Toaster } from "react-hot-toast";
import Swal from "sweetalert2";
import dynamic from "next/dynamic";
import { ProductImageUpload } from "./components/ProductImageUpload";
import { SEOPreview } from "./components/SEOPreview";
import KeywordInput from "./components/KeywordInput";
import SizeVariantManager from "./components/SizeVariantManager";
import ColorVariantManager from "./components/ColorVariantManager";
import { TranslationInput } from "./components/TranslationInput";
import ProductFAQs from "./components/ProductFAQs";

// Interfaces
interface Category {
  id: number;
  name: string;
}
interface Language {
  id: number;
  code: string;
  name: string;
}
interface Color {
  id: number;
  name: string;
  hex_value: string;
}
interface Size {
  id: number;
  name: string;
}

// FAQ Interface
interface FAQ {
  id: number | string;
  question: string;
  answer: string;
  translations?: Record<string, { question: string; answer: string }>;
}

// Variant interfaces
interface SizeVariant {
  size_id: number | string;
  size_name: string;
  inventory: number;
  is_custom?: boolean;
  translations?: Record<string, { name: string }>;
}

interface ColorVariant {
  color_id: string;
  color_name: string;
  color_hex: string;
  inventory: number;
  images: { previews: string[]; files: File[] };
  translations?: Record<string, { name: string }>;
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

// Form schema with essential SEO fields
const formSchema = z.object({
  base_name: z.string().min(1, "Product name is required"),
  sku: z.string().min(1, "SKU is required"),
  handle: z.string().min(1, "Handle is required"),
  category: z.number().min(1, "Category is required"),
  base_price: z.coerce.number().min(0, "Price must be 0 or greater"),
  sale_price: z.coerce.number().min(0).optional(),
  description: z.string().min(1, "Description is required"),
  themeColor: z.string().optional(), // Add this
  themeName: z.string().optional(),  // Add this

  // Translations
  translations: z
    .object({
      en: z
        .object({
          name: z.string().optional(),
          description: z.string().optional(),
        })
        .optional(),
      ar: z
        .object({
          name: z.string().optional(),
          description: z.string().optional(),
        })
        .optional(),
      fr: z
        .object({
          name: z.string().optional(),
          description: z.string().optional(),
        })
        .optional(),
      de: z
        .object({
          name: z.string().optional(),
          description: z.string().optional(),
        })
        .optional(),
      es: z
        .object({
          name: z.string().optional(),
          description: z.string().optional(),
        })
        .optional(),
    })
    .default({}),

  // Variants
  size_variants: z.array(
    z.object({
      size_id: z.union([z.number(), z.string()]),
      size_name: z.string().min(1, "Size name is required"),
      inventory: z.coerce.number().min(0, "Inventory must be 0 or greater"),
      is_custom: z.boolean().optional().default(false),
      translations: z.record(z.object({ name: z.string() })).optional(),
    })
  ),

  color_variants: z.array(
    z.object({
      color_id: z.string(),
      color_name: z.string().min(1, "Color name is required"),
      color_hex: z.string().min(1, "Color hex is required"),
      inventory: z.coerce.number().min(0, "Inventory must be 0 or greater"),
      images: z
        .object({
          previews: z.array(z.string()),
          files: z.array(z.any()),
        })
        .default({ previews: [], files: [] }),
      translations: z.record(z.object({ name: z.string() })).optional(),
    })
  ),

  // FAQs
  faqs: z.array(
    z.object({
      id: z.union([z.number(), z.string()]),
      question: z.string().min(1, "Question is required"),
      answer: z.string().min(1, "Answer is required"),
      translations: z.record(z.object({ 
        question: z.string(), 
        answer: z.string() 
      })).optional(),
    })
  ).default([]),

  combinations: z
    .array(
      z.object({
        size_id: z.number(),
        color_id: z.number(),
        inventory: z.coerce.number().min(0),
        sku_suffix: z.string().default(""),
      })
    )
    .default([]),

  is_featured: z.boolean().default(false),
  is_active: z.boolean().default(true),
  seo_meta_title: z
    .string()
    .min(1, "Meta title is required")
    .max(60, "Meta title should be 60 characters or less"),
  seo_meta_description: z
    .string()
    .min(1, "Meta description is required")
    .max(160, "Meta description should be 160 characters or less"),
  seo_keywords: z.array(z.string()).default([]),
});

type FormValues = z.infer<typeof formSchema>;

export default function AddProductPage() {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [productImages, setProductImages] = useState<{
    previews: string[];
    files: File[];
  }>({ previews: [], files: [] });
  const [loading, setLoading] = useState(false);
  const [categories, setCategories] = useState<Category[]>([]);
  const [languages, setLanguages] = useState<Language[]>([]);
  const [colors, setColors] = useState<Color[]>([]);
  const [sizes, setSizes] = useState<Size[]>([]);
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [addingSize, setAddingSize] = useState(false);
  const [addingColor, setAddingColor] = useState(false);
  const [addingFaq, setAddingFaq] = useState(false);
  const [activeTab, setActiveTab] = useState("basic");
  const [formProgress, setFormProgress] = useState(0);



  // Add these state declarations inside the component
  const previousHandleRef = useRef("");
  const API_URL = process.env.NEXT_PUBLIC_API_URL;

  const {
    register,
    handleSubmit,
    formState: { errors },
    watch,
    setValue,
    getValues,
    reset,
    trigger,
  } = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      base_name: "",
      sku: "",
      handle: "",
      category: 0,
      base_price: 0,
      sale_price: 0,
      description: "",
      themeColor:"",
      themeName:"",
      is_featured: false,
      is_active: true,
      seo_meta_title: "",
      seo_meta_description: "",
      seo_keywords: [],
      size_variants: [],
      color_variants: [],
      faqs: [],
      combinations: [],
      translations: {},
    },
  });

  const descriptionValue = watch("description");
  const productName = watch("base_name");
  const metaTitle = watch("seo_meta_title");
  const metaDescription = watch("seo_meta_description");
  const keywords = watch("seo_keywords") || [];
  const handleValue = watch("handle");
  const sizeVariants = watch("size_variants") || [];
  const colorVariants = watch("color_variants") || [];
  const faqs = watch("faqs") || [];
  const basePrice = watch("base_price") || 0;
  const categoryValue = watch("category");
  const isActive = watch("is_active");
  const isFeatured = watch("is_featured");

  const [translations, setTranslations] = useState<
    Record<string, { name?: string; description?: string }>
  >({});

  // Calculate form completion progress
useEffect(() => {
  const requiredFields = [
    productName?.trim(), // Product name
    sizeVariants.length > 0 || colorVariants.length > 0,
    handleValue?.trim(), // URL handle
    categoryValue > 0, // Category selected
    basePrice >= 0, // Valid price
    descriptionValue?.trim(), // Description
    metaTitle?.trim(), // Meta title
    metaDescription?.trim(), // Meta description
    productImages.previews.length > 0, // At least one image
  ];

  const completed = requiredFields.filter(Boolean).length;
  const progress = Math.round((completed / requiredFields.length) * 100);
  setFormProgress(progress);
}, [
  productName,
  handleValue,
  categoryValue,
  basePrice,
  descriptionValue,
  sizeVariants,
  colorVariants,
  metaTitle,
  metaDescription,
  productImages.previews.length, // More specific dependency
]);

  const handleTranslationChange = (
    langCode: string,
    field: string,
    value: string
  ) => {
    setTranslations((prev) => ({
      ...prev,
      [langCode]: {
        ...prev[langCode],
        [field]: value,
      },
    }));
    setValue(`translations.${langCode}.${field}`, value);
  };

  // Auto-fill SEO fields when product name changes
  useEffect(() => {
    if (productName) {
      // Auto-generate URL handle
      const generatedHandle = productName
        .toLowerCase()
        .replace(/[^\w\s-]/g, "")
        .replace(/\s+/g, "-")
        .replace(/-+/g, "-")
        .trim();

      if (!handleValue || handleValue === previousHandleRef.current) {
        setValue("handle", generatedHandle);
        previousHandleRef.current = generatedHandle;
      }

      // Auto-generate Meta Title
      if (!metaTitle || metaTitle === getValues("seo_meta_title")) {
        setValue("seo_meta_title", productName);
      }

      // Auto-generate Meta Description
      if (
        !metaDescription ||
        metaDescription === getValues("seo_meta_description")
      ) {
        const autoDescription = `Buy ${productName} at best price. High quality product with fast shipping. Best deals and offers available.`;
        setValue("seo_meta_description", autoDescription);
      }
    }
  }, [
    productName,
    metaTitle,
    metaDescription,
    handleValue,
    setValue,
    getValues,
  ]);

  // API request utility
  const apiRequest = async (
    url: string,
    method: string,
    body?: any,
    successMessage?: string
  ) => {
    try {
      const headers: HeadersInit = {};
      if (!(body instanceof FormData))
        headers["Content-Type"] = "application/json";
      const res = await fetch(url, {
        method,
        headers,
        body: body instanceof FormData ? body : JSON.stringify(body),
        credentials: "include",
      });
      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(
          errorData.message ||
            errorData.error ||
            `Failed to ${method.toLowerCase()} data`
        );
      }
      if (successMessage) toast.success(successMessage);
      return res;
    } catch (err) {
      toast.error((err as Error).message || "An error occurred.");
      throw err;
    }
  };

  // Fetch data functions
  const fetchCategories = async () => {
    setLoading(true);
    try {
      const res = await apiRequest(`${API_URL}/api/categories`, "GET");
      const data = await res.json();
      setCategories(Array.isArray(data) ? data : data.categories || []);
    } finally {
      setLoading(false);
    }
  };

  const fetchLanguage = async () => {
    setLoading(true);
    try {
      const res = await apiRequest(`${API_URL}/api/languages`, "GET");
      const data = await res.json();
      setLanguages(Array.isArray(data) ? data : data.languages || []);
    } finally {
      setLoading(false);
    }
  };

  const fetchColors = async () => {
    setLoading(true);
    try {
      const res = await apiRequest(`${API_URL}/api/settings/colors`, "GET");
      const data = await res.json();
      setColors(Array.isArray(data) ? data : data.colors || []);
    } finally {
      setLoading(false);
    }
  };

  const fetchSizes = async () => {
    setLoading(true);
    try {
      const res = await apiRequest(`${API_URL}/api/settings/sizes`, "GET");
      const data = await res.json();
      setSizes(Array.isArray(data) ? data : data.sizes || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (API_URL) {
      fetchCategories();
      fetchColors();
      fetchSizes();
      fetchLanguage();
    }
  }, []);

  // Image upload handlers
  const handleProductImageUpload = (files: FileList) => {
    const newFiles = Array.from(files).filter(
      (file) =>
        ["image/jpeg", "image/png", "image/gif", "image/webp"].includes(
          file.type
        ) && file.size <= 5 * 1024 * 1024
    );

    const previews: string[] = [];
    newFiles.forEach((file) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        if (e.target?.result) {
          previews.push(e.target.result as string);
          if (previews.length === newFiles.length)
            setProductImages((prev) => ({
              previews: [...prev.previews, ...previews],
              files: [...prev.files, ...newFiles],
            }));
        }
      };
      reader.readAsDataURL(file);
    });
  };

  const removeProductImage = (idx: number) => {
    setProductImages((prev) => ({
      previews: prev.previews.filter((_, i) => i !== idx),
      files: prev.files.filter((_, i) => i !== idx),
    }));
  };

  const handleImageReorder = (fromIndex: number, toIndex: number) => {
    setProductImages((prev) => {
      const newPreviews = [...prev.previews];
      const newFiles = [...prev.files];

      const [movedPreview] = newPreviews.splice(fromIndex, 1);
      const [movedFile] = newFiles.splice(fromIndex, 1);

      newPreviews.splice(toIndex, 0, movedPreview);
      newFiles.splice(toIndex, 0, movedFile);

      return { previews: newPreviews, files: newFiles };
    });
  };

  const handleSetMainImage = (index: number) => {
    setProductImages((prev) => {
      const newPreviews = [...prev.previews];
      const newFiles = [...prev.files];

      const [selectedImage] = newPreviews.splice(index, 1);
      const [selectedFile] = newFiles.splice(index, 1);

      newPreviews.unshift(selectedImage);
      newFiles.unshift(selectedFile);

      return { previews: newPreviews, files: newFiles };
    });
  };

  // Size and Color variant handlers
  const handleSizeVariantsChange = (sizeVariants: SizeVariant[]) => {
    setValue("size_variants", sizeVariants);
  };

  const handleColorVariantsChange = (colorVariants: ColorVariant[]) => {
    setValue("color_variants", colorVariants);
  };

  // FAQ handlers
  const handleFaqsChange = (updatedFaqs: FAQ[]) => {
    setValue("faqs", updatedFaqs);
  };

  // Add size handler
  const handleAddSize = async (sizeData: { name: string }) => {
    setAddingSize(true);
    try {
      await apiRequest(
        `${API_URL}/api/settings/sizes`,
        "POST",
        { name: sizeData.name.toUpperCase() },
        "Size added successfully!"
      );
      fetchSizes();
    } finally {
      setAddingSize(false);
    }
  };

  // Add color handler
  const handleAddColor = async (colorData: {
    name: string;
    hex_value: string;
  }) => {
    setAddingColor(true);
    try {
      await apiRequest(
        `${API_URL}/api/settings/colors`,
        "POST",
        colorData,
        "Color added successfully!"
      );
      fetchColors();
    } finally {
      setAddingColor(false);
    }
  };

  // Add FAQ handler
  const handleAddFaq = async (faqData: { 
    question: string; 
    answer: string; 
    translations?: Record<string, { question: string; answer: string }> 
  }) => {
    setAddingFaq(true);
    try {
      // If you have a backend endpoint for FAQs, use it here
      // For now, we'll just add it to the form state
      const newFaq: FAQ = {
        id: `faq-${Date.now()}`,
        question: faqData.question,
        answer: faqData.answer,
        translations: faqData.translations || {}
      };
      
      setValue("faqs", [...faqs, newFaq]);
      toast.success("FAQ added successfully!");
    } catch (error) {
      toast.error("Failed to add FAQ");
      throw error;
    } finally {
      setAddingFaq(false);
    }
  };

  // SEO Handlers
  const handleAddKeyword = (keyword: string) => {
    const currentKeywords = getValues("seo_keywords") || [];
    if (!currentKeywords.includes(keyword)) {
      setValue("seo_keywords", [...currentKeywords, keyword]);
    }
  };

  const handleRemoveKeyword = (index: number) => {
    const currentKeywords = getValues("seo_keywords") || [];
    setValue(
      "seo_keywords",
      currentKeywords.filter((_, i) => i !== index)
    );
  };

  const copyToClipboard = async (text: string, field: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedField(field);
      toast.success(`Copied ${field} to clipboard`);
      setTimeout(() => setCopiedField(null), 2000);
    } catch (err) {
      toast.error("Failed to copy to clipboard");
    }
  };

  // Form submit - CORRECTED VERSION
  const onSubmit = async (data: FormValues) => {
    setIsSubmitting(true);
    try {
      const formData = new FormData();

      // Basic product data - match your backend field names
      formData.append("base_name", data.base_name);
      formData.append("sku", data.sku);
      formData.append("handle", data.handle);
      formData.append("category_id", data.category.toString());
      formData.append("base_price", data.base_price.toString());
      formData.append("sale_price", (data.sale_price || 0).toString());
      formData.append("description", data.description);
        formData.append("themeColor", data.themeColor || "");
    formData.append("themeName", data.themeName || "");
      formData.append("is_featured", data.is_featured.toString());
      formData.append("is_active", data.is_active.toString());

      // SEO fields - match your backend field names
      formData.append("seo_meta_title", data.seo_meta_title);
      formData.append("seo_meta_description", data.seo_meta_description);
      formData.append("seo_meta_keywords", JSON.stringify(data.seo_keywords));

      // Handle sizes and colors arrays for backend
      const sizeIds = data.size_variants.map(variant => 
        typeof variant.size_id === 'number' ? variant.size_id : null
      ).filter(Boolean);
      
      const colorIds = data.color_variants.map(variant => 
        parseInt(variant.color_id) || null
      ).filter(Boolean);

      // Add sizes and colors as arrays (your backend expects these)
      formData.append("sizes", JSON.stringify(sizeIds));
      formData.append("colors", JSON.stringify(colorIds));

      // Calculate total inventory from variants
      const totalInventory = 
        data.size_variants.reduce((sum, v) => sum + v.inventory, 0) +
        data.color_variants.reduce((sum, v) => sum + v.inventory, 0);
      
      formData.append("inventory", totalInventory.toString());

      // Handle translations - your backend expects specific structure
      const translationsData = [{
        language_id: 1, // English as default
        name: data.base_name,
        description: data.description,
        meta_title: data.seo_meta_title || data.base_name,
        meta_description: data.seo_meta_description || data.description,
      }];

      // Add other language translations if provided
      Object.entries(data.translations || {}).forEach(([langCode, translation]) => {
        if (translation?.name || translation?.description) {
          const languageIdMap: Record<string, number> = {
            'en': 1,
            'es': 2,
            'fr': 3,
            'de': 4,
            'ar': 5
          };
          
          const langId = languageIdMap[langCode];
          if (langId) {
            translationsData.push({
              language_id: langId,
              name: translation.name || data.base_name,
              description: translation.description || data.description,
              meta_title: data.seo_meta_title || data.base_name,
              meta_description: data.seo_meta_description || data.description,
            });
          }
        }
      });

      formData.append("translations", JSON.stringify(translationsData));

      // Size variants data
      if (data.size_variants.length > 0) {
        const sizeVariantsData = data.size_variants.map(variant => ({
          size_id: variant.is_custom ? null : variant.size_id,
          size_name: variant.size_name,
          inventory: variant.inventory,
          is_custom: variant.is_custom || false,
          translations: variant.translations || {}
        }));
        formData.append("size_variants_data", JSON.stringify(sizeVariantsData));
      }

      // Color variants data
      if (data.color_variants.length > 0) {
        const colorVariantsData = data.color_variants.map(variant => ({
          color_id: variant.color_id,
          color_name: variant.color_name,
          color_hex: variant.color_hex,
          inventory: variant.inventory,
          translations: variant.translations || {},
          sku_suffix: variant.color_name.toUpperCase().substring(0, 3),
          images: variant.images
        }));
        formData.append("color_variants_data", JSON.stringify(colorVariantsData));
      }

      // FAQs data
      if (data.faqs.length > 0) {
        formData.append("faqs", JSON.stringify(data.faqs));
      }

      // Combinations data (size + color combinations)
      if (data.combinations.length > 0) {
        formData.append("combinations", JSON.stringify(data.combinations));
      }

      // Main product images
      if (productImages.files.length > 0) {
        productImages.files.forEach((file, index) => {
          formData.append(`productImages`, file);
        });
      }

      // Color variant images
      data.color_variants.forEach((variant, variantIndex) => {
        if (variant.images && variant.images.files.length > 0) {
          const colorHex = variant.color_hex.replace('#', '');
          variant.images.files.forEach((file, fileIndex) => {
            formData.append(`colorImages[${colorHex}]`, file);
          });
        }
      });

      console.log('Sending product data to backend:', {
        base_name: data.base_name,
        sku: data.sku,
        handle: data.handle,
        category_id: data.category,
        base_price: data.base_price,
        sizes: sizeIds,
        colors: colorIds,
        total_inventory: totalInventory,
        translations_count: translationsData.length,
        size_variants: data.size_variants.length,
        color_variants: data.color_variants.length,
        faqs: data.faqs.length,
        main_images: productImages.files.length,
        color_images: data.color_variants.reduce((sum, v) => sum + (v.images?.files.length || 0), 0)
      });

      // Send to your backend API
      const response = await apiRequest(
        `${API_URL}/api/products`,
        "POST",
        formData,
        "Product created successfully!"
      );

      const responseData = await response.json();
      console.log('Backend response:', responseData);

      // Show success message
      Swal.fire({
        icon: "success",
        title: "Product Created!",
        html: `
          <div class="text-left">
            <p><strong>Product:</strong> ${data.base_name}</p>
            <p><strong>SKU:</strong> ${data.sku}</p>
            <p><strong>Price:</strong> $${data.base_price}</p>
            <p><strong>Sizes:</strong> ${sizeIds.length}</p>
            <p><strong>Colors:</strong> ${colorIds.length}</p>
            <p><strong>FAQs:</strong> ${data.faqs.length}</p>
            <p><strong>Total Inventory:</strong> ${totalInventory}</p>
            <p><strong>Translations:</strong> ${translationsData.length} languages</p>
          </div>
        `,
        confirmButtonText: "View Products",
        showCancelButton: true,
        cancelButtonText: "Add Another"
      }).then((result) => {
        if (result.isConfirmed) {
          router.push("/admin/products");
        } else {
          // Reset form for adding another product
          reset();
          setProductImages({ previews: [], files: [] });
          setTranslations({});
          setActiveTab("basic");
        }
      });

    } catch (e: any) {
      console.error('Error creating product:', e);
      
      let errorMessage = e.message || "Something went wrong while creating the product.";
      
      // Handle specific backend error cases
      if (e.message?.includes('SKU')) {
        errorMessage = "SKU already exists. Please choose a different SKU.";
      } else if (e.message?.includes('handle')) {
        errorMessage = "Product URL handle already exists. Please choose a different product name.";
      } else if (e.message?.includes('category')) {
        errorMessage = "Invalid category selected.";
      } else if (e.message?.includes('color') || e.message?.includes('size')) {
        errorMessage = "Invalid colors or sizes selected.";
      } else if (e.message?.includes('required fields')) {
        errorMessage = "Please fill in all required fields.";
      } else if (e.message?.includes('file field')) {
        errorMessage = "Invalid image file format or field name. Please check your images.";
      }

      Swal.fire({
        icon: "error",
        title: "Creation Failed",
        text: errorMessage
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!API_URL)
    return (
      <Card className="container mx-auto py-6">
        <CardHeader>
          <CardTitle>Error</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-destructive">API URL not configured.</p>
        </CardContent>
      </Card>
    );

  if (loading)
    return (
      <Card className="container mx-auto py-6">
        <CardContent className="flex justify-center items-center min-h-[200px]">
          <div className="text-center text-muted-foreground">
            <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary mx-auto mb-2"></div>
            Loading product data...
          </div>
        </CardContent>
      </Card>
    );

  return (
    <div className="container mx-auto py-6 space-y-6">
      <Toaster />

      {/* Header with Progress */}
      <div className="flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link
              href="/admin/products"
              className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
            >
              <ArrowLeft className="h-4 w-4" /> Back to Products
            </Link>
            <div>
              <h1 className="text-3xl font-bold tracking-tight bg-gradient-to-r from-primary to-primary/60 bg-clip-text text-transparent">
                Add New Product
              </h1>
              <p className="text-muted-foreground">
                Create a new product for your store
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            {/* In the header section, replace the progress display with this: */}
<div className="text-right">
  <div className="flex items-center gap-2 text-sm text-muted-foreground">
    <span>Form Completion</span>
    <Badge variant={formProgress === 100 ? "default" : "secondary"}>
      {formProgress}%
    </Badge>
  </div>
  <Progress value={formProgress} className="w-32 h-2" />
  {formProgress < 100 && (
    <p className="text-xs text-amber-600 mt-1">
      {8 - Math.round((formProgress / 100) * 8)} fields remaining
    </p>
  )}
</div>
          </div>
        </div>

        {/* Progress Indicators */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-xs ">
          <div
            className={`flex items-center gap-2 p-3 rounded-lg border ${
             productName?.trim()
                ? "bg-green-50 border-green-200 text-gray-600"
                : "bg-muted/50"
            }`}
          >
            {productName?.trim() ? (
              <CheckCircle className="h-4 w-4 text-green-600" />
            ) : (
              <AlertCircle className="h-4 w-4 text-muted-foreground" />
            )}
            <span>Product Name</span>
          </div>
          <div
            className={`flex items-center gap-2 p-3 rounded-lg border ${
              productImages.previews.length > 0
                ? "bg-green-50 border-green-200 text-gray-600"
                : "bg-muted/50"
            }`}
          >
            {productImages.previews.length > 0 ? (
              <CheckCircle className="h-4 w-4 text-green-600" />
            ) : (
              <AlertCircle className="h-4 w-4 text-muted-foreground" />
            )}
            <span>Images</span>
          </div>
          <div
            className={`flex items-center gap-2 p-3 rounded-lg border ${
              descriptionValue?.trim()
                ? "bg-green-50 border-green-200 text-gray-600"
                : "bg-muted/50"
            }`}
          >
            {descriptionValue?.trim() ? (
              <CheckCircle className="h-4 w-4 text-green-600" />
            ) : (
              <AlertCircle className="h-4 w-4 text-muted-foreground" />
            )}
            <span>Description</span>
          </div>
          <div className={`flex items-center gap-2 p-3 rounded-lg border ${
    (sizeVariants.length > 0 || colorVariants.length > 0) ? "bg-green-50 border-green-200 text-gray-600" : "bg-muted/50"
  }`}>
    {(sizeVariants.length > 0 || colorVariants.length > 0) ? (
      <CheckCircle className="h-4 w-4 text-green-600" />
    ) : (
      <AlertCircle className="h-4 w-4 text-muted-foreground" />
    )}
    <span>Variants ({sizeVariants.length + colorVariants.length})</span>
  </div>
          <div
            className={`flex items-center gap-2 p-3 rounded-lg border ${
              metaTitle?.trim() && metaDescription?.trim()
                ? "bg-green-50 border-green-200 text-gray-600"
                : "bg-muted/50"
            }`}
          >
           {metaTitle?.trim() && metaDescription?.trim() ? (
              <CheckCircle className="h-4 w-4 text-green-600" />
            ) : (
              <AlertCircle className="h-4 w-4 text-muted-foreground" />
            )}
            <span>SEO</span>
          </div>
        </div>
        {/* Missing Fields Warning - Show when progress < 100% */}
{formProgress < 100 && (
  <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
    <div className="flex items-center gap-2 text-amber-800">
      <AlertCircle className="h-4 w-4" />
      <span className="font-medium">Complete these required fields to create product:</span>
    </div>
    <div className="mt-2 text-sm text-amber-700 grid grid-cols-2 gap-1">
      {!productName?.trim() && <span>• Product Name</span>}
      {!handleValue?.trim() && <span>• URL Handle</span>}
      {categoryValue <= 0 && <span>• Category</span>}
      {basePrice < 0 && <span>• Base Price</span>}
      {!descriptionValue?.trim() && <span>• Description</span>}
      {!(sizeVariants.length > 0 || colorVariants.length > 0) && <span>• Size or Color Variants</span>}
      {!metaTitle?.trim() && <span>• Meta Title</span>}
      {!metaDescription?.trim() && <span>• Meta Description</span>}
      {productImages.previews.length === 0 && <span>• Product Images</span>}
    </div>
  </div>
)}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Sidebar */}
        <div className="lg:col-span-1 space-y-6">
          {/* Quick Actions */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <Settings className="h-4 w-4" />
                Quick Actions
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <Button
                variant="outline"
                className="w-full justify-start"
                onClick={() => document.getElementById("base_name")?.focus()}
              >
                <Package className="h-4 w-4 mr-2" />
                Edit Basic Info
              </Button>
              <Button
                variant="outline"
                className="w-full justify-start"
                onClick={() => setActiveTab("media")}
              >
                <Image className="h-4 w-4 mr-2" />
                Manage Images
              </Button>
              <Button
                variant="outline"
                className="w-full justify-start"
                onClick={() => setActiveTab("shipping")}
              >
                <HelpCircle className="h-4 w-4 mr-2" />
                Manage FAQs
              </Button>
              <Button
                variant="outline"
                className="w-full justify-start"
                onClick={() => setActiveTab("seo")}
              >
                <Search className="h-4 w-4 mr-2" />
                Optimize SEO
              </Button>
            </CardContent>
          </Card>

          {/* Status Card */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium">Status</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <Label
                  htmlFor="is_active"
                  className="text-sm font-medium cursor-pointer flex items-center gap-2"
                >
                  <div
                    className={`w-2 h-2 rounded-full ${
                      isActive ? "bg-green-500" : "bg-gray-300"
                    }`}
                  />
                  Active
                </Label>
                <Checkbox
                  id="is_active"
                  checked={isActive}
                  onCheckedChange={(checked) =>
                    setValue("is_active", checked as boolean)
                  }
                />
              </div>
              <div className="flex items-center justify-between">
                <Label
                  htmlFor="is_featured"
                  className="text-sm font-medium cursor-pointer flex items-center gap-2"
                >
                  <Tag className="h-4 w-4" />
                  Featured
                </Label>
                <Checkbox
                  id="is_featured"
                  checked={isFeatured}
                  onCheckedChange={(checked) =>
                    setValue("is_featured", checked as boolean)
                  }
                />
              </div>
            </CardContent>
          </Card>

          {/* Inventory Summary */}
          {(sizeVariants.length > 0 || colorVariants.length > 0 || faqs.length > 0) && (
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-medium">
                  Product Summary
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {sizeVariants.length > 0 && (
                  <div>
                    <Label className="text-xs font-medium text-muted-foreground">
                      Sizes
                    </Label>
                    <div className="mt-1 space-y-1">
                      {sizeVariants.map((variant) => {
                        const size = sizes.find(
                          (s) => s.id === variant.size_id
                        ) || { name: variant.size_name };
                        return (
                          <div
                            key={variant.size_id}
                            className="flex justify-between text-sm"
                          >
                            <span>{size.name}</span>
                            <Badge
                              variant={
                                variant.inventory > 0 ? "default" : "secondary"
                              }
                            >
                              {variant.inventory}
                            </Badge>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
                {colorVariants.length > 0 && (
                  <div>
                    <Label className="text-xs font-medium text-muted-foreground">
                      Colors
                    </Label>
                    <div className="mt-1 space-y-1">
                      {colorVariants.map((variant) => (
                        <div
                          key={variant.color_id}
                          className="flex justify-between text-sm"
                        >
                          <div className="flex items-center gap-2">
                            <div
                              className="w-3 h-3 rounded border"
                              style={{ backgroundColor: variant.color_hex }}
                            />
                            <span>{variant.color_name}</span>
                          </div>
                          <Badge
                            variant={
                              variant.inventory > 0 ? "default" : "secondary"
                            }
                          >
                            {variant.inventory}
                          </Badge>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                {faqs.length > 0 && (
                  <div>
                    <Label className="text-xs font-medium text-muted-foreground">
                      FAQs
                    </Label>
                    <div className="mt-1">
                      <div className="text-sm text-muted-foreground">
                        {faqs.length} questions added
                      </div>
                    </div>
                  </div>
                )}
                <div className="pt-2 border-t">
                  <div className="flex justify-between font-medium text-sm">
                    <span>Total Inventory:</span>
                    <span className="text-primary">
                      {sizeVariants.reduce((sum, v) => sum + v.inventory, 0) +
                        colorVariants.reduce((sum, v) => sum + v.inventory, 0)}
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* SEO Preview Card */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <Globe className="h-4 w-4" />
                SEO Preview
              </CardTitle>
            </CardHeader>
            <CardContent>
              <SEOPreview
                title={metaTitle}
                description={metaDescription}
                url={`yourdomain.com/products/${
                  handleValue || "product-handle"
                }`}
              />
            </CardContent>
          </Card>
        </div>

        {/* Main Form */}
        <div className="lg:col-span-3">
          <Card>
            <CardHeader>
              <Tabs
                value={activeTab}
                onValueChange={setActiveTab}
                className="w-full"
              >
                <TabsList className="grid grid-cols-5 mb-4">
                  <TabsTrigger
                    value="basic"
                    className="flex items-center gap-2"
                  >
                    <Package className="h-4 w-4" />
                    Basic
                  </TabsTrigger>
                  <TabsTrigger
                    value="media"
                    className="flex items-center gap-2"
                  >
                    <Image className="h-4 w-4" />
                    Media
                  </TabsTrigger>
                  <TabsTrigger
                    value="variants"
                    className="flex items-center gap-2"
                  >
                    <Palette className="h-4 w-4" />
                    Variants
                  </TabsTrigger>
                  <TabsTrigger
                    value="shipping"
                    className="flex items-center gap-2"
                  >
                    <HelpCircle className="h-4 w-4" />
                    FAQs
                  </TabsTrigger>
                  <TabsTrigger value="seo" className="flex items-center gap-2">
                    <Search className="h-4 w-4" />
                    SEO
                  </TabsTrigger>
                </TabsList>

                <form onSubmit={handleSubmit(onSubmit)}>
                  {/* Basic Info Tab */}
                  <TabsContent value="basic" className="space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-1 gap-6">
                      <div className="space-y-2">
                        <Label
                          htmlFor="base_name"
                          className="text-sm font-medium flex items-center gap-2"
                        >
                          <Package className="h-4 w-4" />
                          Product Name *
                        </Label>
                        <Input
                          id="base_name"
                          {...register("base_name")}
                          placeholder="e.g., Nike Air Max 270 Running Shoes"
                          className={
                            errors.base_name ? "border-destructive" : ""
                          }
                        />
                        {errors.base_name && (
                          <p className="text-sm text-destructive flex items-center gap-1">
                            <AlertCircle className="h-3 w-3" />
                            {errors.base_name.message}
                          </p>
                        )}
                      </div>
                      {/* Description with Translations */}
                    <div className="space-y-4">
                      <Label
                        htmlFor="description"
                        className="text-sm font-medium"
                      >
                        Description *
                      </Label>
                      <TiptapEditor
                        value={descriptionValue}
                        onChange={(val) => setValue("description", val)}
                      />
                      {errors.description && (
                        <p className="text-sm text-destructive flex items-center gap-1">
                          <AlertCircle className="h-3 w-3" />
                          {errors.description.message}
                        </p>
                      )}

                      {/* Translations */}
                {languages.length > 0 && (
    <div className="flex items-center justify-between p-4 border rounded-lg bg-muted/5">
      <div>
        <Label className="text-sm font-medium">Multilingual Content</Label>
        <p className="text-xs text-muted-foreground">
          Add translations for different languages
        </p>
      </div>
      <TranslationInput
        languages={languages}
        translations={translations}
        onTranslationChange={handleTranslationChange}
        baseName={productName}
        baseDescription={descriptionValue}
      />
    </div>
  )}
                    </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                      <div className="space-y-2">
                        <Label htmlFor="handle" className="text-sm font-medium">
                          URL Handle *
                          
                        </Label>
                        <Input
                          id="handle"
                          {...register("handle")}
                          placeholder="e.g., nike-air-max-270-running-shoes"
                          className={errors.handle ? "border-destructive" : ""}
                        />
                        {errors.handle && (
                          <p className="text-sm text-destructive flex items-center gap-1">
                            <AlertCircle className="h-3 w-3" />
                            {errors.handle.message}
                          </p>
                        )}
                      </div>
                      
                       <div className="space-y-2">
                        <Label
                          htmlFor="sku"
                          className="text-sm font-medium flex items-center gap-2"
                        >
                          <Hash className="h-4 w-4" />
                          SKU *
                        </Label>
                        <Input
                          id="sku"
                          {...register("sku")}
                          placeholder="e.g., NK-AM270-001"
                          className={errors.sku ? "border-destructive" : ""}
                        />
                        {errors.sku && (
                          <p className="text-sm text-destructive flex items-center gap-1">
                            <AlertCircle className="h-3 w-3" />
                            {errors.sku.message}
                          </p>
                        )}
                      </div>
                      <div className="space-y-2">
                        <Label
                          htmlFor="category"
                          className="text-sm font-medium"
                        >
                          Category *
                        </Label>
                        <Select
                          value={categoryValue?.toString()}
                          onValueChange={(val) =>
                            setValue("category", Number(val))
                          }
                        >
                          <SelectTrigger
                            className={
                              errors.category ? "border-destructive" : ""
                            }
                          >
                            <SelectValue placeholder="Select category" />
                          </SelectTrigger>
                          <SelectContent>
                            {categories.map((cat) => (
                              <SelectItem
                                key={cat.id}
                                value={cat.id.toString()}
                              >
                                {cat.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        {errors.category && (
                          <p className="text-sm text-destructive flex items-center gap-1">
                            <AlertCircle className="h-3 w-3" />
                            {errors.category.message}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="space-y-2">
                        <Label
                          htmlFor="base_price"
                          className="text-sm font-medium"
                        >
                          Base Price *
                        </Label>
                        <Input
                          id="base_price"
                          type="number"
                          step="0.01"
                          {...register("base_price", { valueAsNumber: true })}
                          placeholder="0.00"
                          className={
                            errors.base_price ? "border-destructive" : ""
                          }
                        />
                        {errors.base_price && (
                          <p className="text-sm text-destructive flex items-center gap-1">
                            <AlertCircle className="h-3 w-3" />
                            {errors.base_price.message}
                          </p>
                        )}
                      </div>
                      <div className="space-y-2">
                        <Label
                          htmlFor="sale_price"
                          className="text-sm font-medium"
                        >
                          Sale Price
                          <span className="text-xs text-muted-foreground ml-2">
                            Optional
                          </span>
                        </Label>
                        <Input
                          id="sale_price"
                          type="number"
                          step="0.01"
                          {...register("sale_price", { valueAsNumber: true })}
                          placeholder="0.00"
                        />
                      </div>
                    </div>

                   
                  </TabsContent>

                  {/* Media Tab */}
                  <TabsContent value="media">
                    <ProductImageUpload
                      previews={productImages.previews}
                      onUpload={handleProductImageUpload}
                      onRemove={removeProductImage}
                      onReorder={handleImageReorder}
                      onSetMain={handleSetMainImage}
                      onThemeColorChange={(color) => setValue("themeColor", color)}  // ✅ new
  onThemeNameChange={(name) => setValue("themeName", name)}
                    />
                  </TabsContent>

                  {/* Variants Tab */}
                  <TabsContent value="variants" className="space-y-6">
                    <SizeVariantManager
                      sizes={sizes}
                      variants={sizeVariants}
                      onVariantChange={handleSizeVariantsChange}
                      onAddSize={handleAddSize}
                      addingSize={addingSize}
                      API_URL={API_URL}
                      languages={languages}
                      enableTranslations={true} // Enable translation features
                    />

                    <ColorVariantManager
                      colors={colors}
                      variants={colorVariants}
                      onVariantChange={handleColorVariantsChange}
                      onAddColor={handleAddColor}
                      addingColor={addingColor}
                  
                    />
                  </TabsContent>

                  {/* Shipping & Offers Tab */}
                  <TabsContent value="shipping" className="space-y-6">
                    <ProductFAQs
                      faqs={faqs}
                      onFaqsChange={handleFaqsChange}
                      onAddFaq={handleAddFaq}
                      addingFaq={addingFaq}
                      languages={languages}
                      enableTranslations={true}
                    />
                  </TabsContent>

                  {/* SEO Tab */}
                  <TabsContent value="seo" className="space-y-6">
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <Label
                          htmlFor="seo_meta_title"
                          className="text-sm font-medium"
                        >
                          Meta Title *
                        </Label>
                        <div className="flex items-center gap-2">
                          <span className="text-xs text-muted-foreground">
                            {metaTitle.length}/60
                          </span>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() =>
                              copyToClipboard(metaTitle, "meta title")
                            }
                            className="h-6 w-6 p-0"
                          >
                            {copiedField === "meta title" ? (
                              <CheckCheck className="h-3 w-3 text-green-600" />
                            ) : (
                              <Copy className="h-3 w-3" />
                            )}
                          </Button>
                        </div>
                      </div>
                      <Input
                        id="seo_meta_title"
                        {...register("seo_meta_title")}
                        placeholder="Enter meta title (max 60 characters)"
                        className={
                          errors.seo_meta_title ? "border-destructive" : ""
                        }
                      />
                      {errors.seo_meta_title && (
                        <p className="text-sm text-destructive flex items-center gap-1">
                          <AlertCircle className="h-3 w-3" />
                          {errors.seo_meta_title.message}
                        </p>
                      )}
                    </div>

                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <Label
                          htmlFor="seo_meta_description"
                          className="text-sm font-medium"
                        >
                          Meta Description *
                        </Label>
                        <div className="flex items-center gap-2">
                          <span className="text-xs text-muted-foreground">
                            {metaDescription.length}/160
                          </span>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() =>
                              copyToClipboard(
                                metaDescription,
                                "meta description"
                              )
                            }
                            className="h-6 w-6 p-0"
                          >
                            {copiedField === "meta description" ? (
                              <CheckCheck className="h-3 w-3 text-green-600" />
                            ) : (
                              <Copy className="h-3 w-3" />
                            )}
                          </Button>
                        </div>
                      </div>
                      <Textarea
                        id="seo_meta_description"
                        {...register("seo_meta_description")}
                        placeholder="Enter meta description (max 160 characters)"
                        rows={3}
                        className={
                          errors.seo_meta_description
                            ? "border-destructive"
                            : ""
                        }
                      />
                      {errors.seo_meta_description && (
                        <p className="text-sm text-destructive flex items-center gap-1">
                          <AlertCircle className="h-3 w-3" />
                          {errors.seo_meta_description.message}
                        </p>
                      )}
                    </div>

                    <div className="space-y-3">
                      <Label className="text-sm font-medium">Keywords</Label>
                      <KeywordInput
                        keywords={keywords}
                        onAddKeyword={handleAddKeyword}
                        onRemoveKeyword={handleRemoveKeyword}
                      />
                      <p className="text-xs text-muted-foreground">
                        Add relevant keywords to improve search visibility
                      </p>
                    </div>
                  </TabsContent>

                  {/* Submit Button */}
                  <div className="flex gap-4 pt-6 border-t mt-6">
  <Button
    type="submit"
    disabled={isSubmitting || formProgress < 100}
    className="flex-1 bg-gradient-to-r from-primary to-primary/90 hover:from-primary/90 hover:to-primary"
  >
    {isSubmitting ? (
      <>
        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-current mr-2"></div>
        Creating Product...
      </>
    ) : formProgress < 100 ? (
      <>
        <AlertCircle className="mr-2 h-4 w-4" />
        Complete All Required Fields ({formProgress}%)
      </>
    ) : (
      <>
        <Plus className="mr-2 h-4 w-4" />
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
              </Tabs>
            </CardHeader>
          </Card>
        </div>
      </div>
    </div>
  );
}