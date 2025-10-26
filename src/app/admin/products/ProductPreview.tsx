"use client";
import Swal from "sweetalert2";
import  Product  from "./types/Product";
import { Eye } from "lucide-react";

interface ProductPreviewProps {
  product: Product;
  getImageUrl: (path: string) => string;
}

export default function ProductPreview({ product, getImageUrl }: ProductPreviewProps) {
  const handlePreview = () => {
    const primaryImage = product.images?.find(img => img.is_primary === 1) || product.images?.[0];
    const imgUrl = primaryImage ? getImageUrl(primaryImage.image_url) : "/no-image.png";

    const variantHTML = product.variants?.length
      ? `
        <div style="margin-top:12px;padding-top:12px;border-top:1px solid #e5e7eb;">
          <h4 style="font-size:14px;font-weight:600;margin-bottom:8px;color:#374151;">Variants:</h4>
          <div style="max-height:200px;overflow-y:auto;">
            ${product.variants
              .map(
                (v) => `
              <div style="padding:6px 0;border-bottom:1px solid #f3f4f6;">
                <div style="font-weight:500;color:#111827;">${v.sku}</div>
                <div style="font-size:12px;color:#6b7280;">
                  ${v.swatch.label || v.color || "No color"} 
                  ${v.swatch.hex_code ? `<span style="display:inline-block;width:12px;height:12px;background:${v.swatch.hex_code};border:1px solid #9ca3af;margin:0 4px;border-radius:50%;vertical-align:middle;"></span>` : ""}
                  | Size: ${v.size || "N/A"} 
                  | Qty: ${v.stock_quantity ?? v.inventory?.on_hand ?? "0"}
                </div>
              </div>`
              )
              .join("")}
          </div>
        </div>`
      : "<div style='margin-top:8px;color:#6b7280;font-style:italic;'>No variants available</div>";

    const seoHTML = `
      <div style="margin-top:12px;padding-top:12px;border-top:1px solid #e5e7eb;">
        <h4 style="font-size:14px;font-weight:600;margin-bottom:6px;color:#374151;">SEO Info:</h4>
        <div style="font-size:13px;color:#4b5563;">
          <div><b>Title:</b> ${product.seo?.title || "—"}</div>
          <div style="margin-top:4px;"><b>Description:</b> ${product.seo?.description || "—"}</div>
          <div style="margin-top:4px;"><b>Keywords:</b> ${product.seo?.keywords || "—"}</div>
        </div>
      </div>
    `;

    Swal.fire({
      title: `<div style="font-size:20px;font-weight:600;color:#111827;">${product.base_name}</div>`,
      html: `
        <div style="text-align:left;">
          <div style="display:flex;gap:16px;margin-bottom:16px;">
            <img src="${imgUrl}" alt="Product Image" style="width:120px;height:120px;object-fit:cover;border-radius:8px;flex-shrink:0;">
            <div style="flex:1;">
              <p style="margin:0 0 8px 0;"><b>SKU:</b> ${product.sku}</p>
              <p style="margin:0 0 8px 0;"><b>Category:</b> ${product.category.name}</p>
              <p style="margin:0 0 8px 0;">
                <b>Theme:</b> ${product.theme.name} 
                <span style="display:inline-block;width:16px;height:16px;background:${product.theme.color};border:1px solid #d1d5db;margin-left:8px;border-radius:50%;vertical-align:middle;"></span>
              </p>
              <p style="margin:0 0 8px 0;"><b>Base Price:</b> $${product.base_price}</p>
              ${product.sale_price ? `<p style="margin:0 0 8px 0;color:#16a34a;"><b>Sale Price:</b> $${product.sale_price}</p>` : ""}
            </div>
          </div>
          <div style="margin-bottom:12px;">
            <b>Description:</b><br/>
            <div style="margin-top:4px;color:#4b5563;">${product.base_description || "<i>No description available</i>"}</div>
          </div>
          ${variantHTML}
          ${seoHTML}
        </div>
      `,
      width: 650,
      showCloseButton: true,
      focusConfirm: false,
      confirmButtonText: "Close",
      background: document.documentElement.classList.contains('dark') ? '#1f2937' : '#ffffff',
      color: document.documentElement.classList.contains('dark') ? '#ffffff' : '#000000',
    });
  };

  return (
    <button
      onClick={handlePreview}
      className="flex items-center gap-2 px-3 py-1 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded transition-colors w-full text-left"
      aria-label={`Preview product ${product.base_name}`}
    >
      <Eye className="h-4 w-4" />
      Preview
    </button>
  );
}