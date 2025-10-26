"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

import Image from "next/image";
import Link from "next/link";
import { 
  X,
  Edit, 
  Package, 
  Palette, 
  Ruler, 
  Tag,
  Search,
  Copy,
  CheckCheck,
  Eye
} from "lucide-react";
import { Product } from "@/app/admin/products/columns";

interface ProductPreviewModalProps {
  product: Product;
  isOpen: boolean;
  onClose: () => void;
}

export function ProductPreviewModal({ product, isOpen, onClose }: ProductPreviewModalProps) {
  const [copiedField, setCopiedField] = useState<string | null>(null);

  // Close on escape key
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };

    if (isOpen) {
      document.addEventListener('keydown', handleEscape);
      document.body.style.overflow = 'hidden';
    }

    return () => {
      document.removeEventListener('keydown', handleEscape);
      document.body.style.overflow = 'unset';
    };
  }, [isOpen, onClose]);

  const copyToClipboard = async (text: string, field: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedField(field);
      setTimeout(() => setCopiedField(null), 2000);
    } catch (err) {
      console.error('Failed to copy to clipboard');
    }
  };

  const mainImage = product.images.main?.[0] || 
                   product.images[product.colors[0]?.name]?.[0] || 
                   product.variants[0]?.images?.[0];

  const getImageUrl = (imagePath: string) => {
    if (!imagePath) return null;
    if (imagePath.startsWith('http')) return imagePath;
    const API_URL = process.env.NEXT_PUBLIC_API_URL;
    if (imagePath.startsWith('/')) return `${API_URL}${imagePath}`;
    return `${API_URL}/${imagePath}`;
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-background/80 backdrop-blur-sm"
        onClick={onClose}
      />
      
      {/* Modal Content */}
      <div className="relative z-50 w-full max-w-4xl max-h-[90vh] bg-background border rounded-lg shadow-lg overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b">
          <h2 className="text-lg font-semibold">Product Preview</h2>
          <Button variant="ghost" size="sm" onClick={onClose}>
            <X className="h-4 w-4" />
          </Button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto max-h-[calc(90vh-80px)]">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Left Column - Images & Basic Info */}
            <div className="space-y-4">
              {/* Main Image */}
              <div className="aspect-square relative rounded-lg border bg-muted overflow-hidden">
                {mainImage ? (
                  <Image 
                    src={getImageUrl(mainImage)} 
                    alt={product.name}
                    fill
                    className="object-cover"
                    sizes="400px"
                  />
                ) : (
                  <div className="flex items-center justify-center w-full h-full bg-muted">
                    <Package className="h-12 w-12 text-muted-foreground" />
                  </div>
                )}
              </div>

              {/* Quick Info */}
              <div className="space-y-3 p-4 border rounded-lg">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">Status</span>
                  <Badge variant={product.isactive === "Y" ? "default" : "secondary"}>
                    {product.isactive === "Y" ? "Active" : "Inactive"}
                  </Badge>
                </div>
                
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">Category</span>
                  <span>{product.category?.name || "Uncategorized"}</span>
                </div>
                
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">SKU</span>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-sm">{product.raw.sku}</span>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => copyToClipboard(product.raw.sku, "sku")}
                      className="h-6 w-6 p-0"
                    >
                      {copiedField === "sku" ? (
                        <CheckCheck className="h-3 w-3 text-green-600" />
                      ) : (
                        <Copy className="h-3 w-3" />
                      )}
                    </Button>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Column - Details */}
            <div className="space-y-4">
              <div className="flex items-start justify-between">
                <div>
                  <h2 className="text-2xl font-bold">{product.name}</h2>
                  <p className="text-xl font-semibold text-primary mt-1">
                    ${product.base_price}
                  </p>
                </div>
                <div className="flex gap-2">
                  <Button asChild>
                    <Link href={`/admin/products/edit/${product.id}`} className="flex items-center gap-2">
                      <Edit className="h-4 w-4" />
                      Edit
                    </Link>
                  </Button>
                </div>
              </div>

              <p className="text-muted-foreground">{product.description}</p>

              <Tabs defaultValue="variants" className="w-full">
                <TabsList className="grid w-full grid-cols-3">
                  <TabsTrigger value="variants" className="flex items-center gap-2">
                    <Package className="h-4 w-4" />
                    Variants
                  </TabsTrigger>
                  <TabsTrigger value="details" className="flex items-center gap-2">
                    <Eye className="h-4 w-4" />
                    Details
                  </TabsTrigger>
                  <TabsTrigger value="seo" className="flex items-center gap-2">
                    <Search className="h-4 w-4" />
                    SEO
                  </TabsTrigger>
                </TabsList>

                <TabsContent value="variants" className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Sizes */}
                    <div className="space-y-2">
                      <h4 className="font-medium flex items-center gap-2">
                        <Ruler className="h-4 w-4" />
                        Sizes ({product.sizes.length})
                      </h4>
                      <div className="flex flex-wrap gap-1">
                        {product.sizes.map((size) => (
                          <Badge key={size.id} variant="secondary">
                            {size.name}
                          </Badge>
                        ))}
                      </div>
                    </div>

                    {/* Colors */}
                    <div className="space-y-2">
                      <h4 className="font-medium flex items-center gap-2">
                        <Palette className="h-4 w-4" />
                        Colors ({product.colors.length})
                      </h4>
                      <div className="flex flex-wrap gap-1">
                        {product.colors.map((color) => (
                          <Badge 
                            key={color.id} 
                            variant="outline"
                            className="flex items-center gap-1"
                            style={{ 
                              backgroundColor: `${color.hex_value}20`,
                              borderColor: color.hex_value
                            }}
                          >
                            <div 
                              className="w-2 h-2 rounded-full"
                              style={{ backgroundColor: color.hex_value }}
                            />
                            {color.name}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Variants Table */}
                  <div className="border rounded-lg">
                    <div className="p-3 border-b bg-muted/50">
                      <h4 className="font-medium">Product Variants</h4>
                    </div>
                    <div className="max-h-60 overflow-y-auto">
                      {product.variants.map((variant) => (
                        <div key={variant.id} className="p-3 border-b last:border-b-0 flex items-center justify-between">
                          <div className="flex-1">
                            <div className="font-medium">{variant.sku}</div>
                            <div className="text-sm text-muted-foreground flex items-center gap-2">
                              <span>{variant.color?.name || 'Unknown'}</span>
                              <span>•</span>
                              <span>{variant.size?.name || 'Unknown'}</span>
                              <span>•</span>
                              <span>Stock: {variant.stock_quantity}</span>
                            </div>
                          </div>
                          <div className="text-right">
                            <div className="font-medium">
                              ${(product.base_price + variant.price_modifier).toFixed(2)}
                            </div>
                            {variant.price_modifier !== 0 && (
                              <div className="text-xs text-muted-foreground">
                                {variant.price_modifier > 0 ? '+' : ''}{variant.price_modifier}
                              </div>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </TabsContent>

                <TabsContent value="details" className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2 p-4 border rounded-lg">
                      <h4 className="font-medium flex items-center gap-2">
                        <Tag className="h-4 w-4" />
                        Product Information
                      </h4>
                      <dl className="space-y-2 text-sm">
                        <div className="flex justify-between">
                          <dt className="text-muted-foreground">Product ID</dt>
                          <dd className="font-mono">{product.id}</dd>
                        </div>
                        <div className="flex justify-between">
                          <dt className="text-muted-foreground">Created</dt>
                          <dd>{new Date(product.raw.created_at).toLocaleDateString()}</dd>
                        </div>
                        <div className="flex justify-between">
                          <dt className="text-muted-foreground">Updated</dt>
                          <dd>{new Date(product.raw.updated_at).toLocaleDateString()}</dd>
                        </div>
                      </dl>
                    </div>
                  </div>
                </TabsContent>

                <TabsContent value="seo" className="space-y-4">
                  <div className="space-y-3 p-4 border rounded-lg">
                    <h4 className="font-medium">Meta Title</h4>
                    <p className="text-sm">{product.seo.meta_title}</p>
                    
                    <h4 className="font-medium mt-4">Meta Description</h4>
                    <p className="text-sm text-muted-foreground">{product.seo.meta_description}</p>
                    
                    <h4 className="font-medium mt-4">Keywords</h4>
                    <p className="text-sm text-muted-foreground">{product.seo.meta_keywords || 'No keywords set'}</p>
                  </div>
                </TabsContent>
              </Tabs>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}