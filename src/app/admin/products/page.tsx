"use client";
import { useState, useEffect, useRef, useMemo, useCallback } from "react";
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
} from "lucide-react";
import Swal from "sweetalert2";
import EditModal from "./EditModal";
import ProductPreview from "./ProductPreview";
import ActionButton from "./ActionButton";
import  Product  from "./types/Product";
import { useRouter } from "next/navigation";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

const getImageUrl = (path: string) => {
  if (!path) return "/no-image.png";
  if (path.startsWith("http")) return path;
  if (path.startsWith("/")) return `${API_URL}${path}`;
  return `${API_URL}/${path}`;
};

export default function ProductsManagement() {
  const router = useRouter();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [error, setError] = useState<string | null>(null);
  const [actionMenu, setActionMenu] = useState<number | null>(null);
  const [page, setPage] = useState(1);
  const itemsPerPage = 10;
  const [editModal, setEditModal] = useState<{ isOpen: boolean; product: Product | null }>({
    isOpen: false,
    product: null,
  });
  const dropdownRefs = useRef<{ [key: number]: HTMLDivElement | null }>({});

  useEffect(() => {
    fetchProducts();
  }, []);

  useEffect(() => {
    const closeMenus = (e: MouseEvent) => {
      if (!(e.target as HTMLElement).closest(".product-action-menu")) {
        setActionMenu(null);
      }
    };
    document.addEventListener("mousedown", closeMenus);
    return () => document.removeEventListener("mousedown", closeMenus);
  }, []);

  const fetchProducts = useCallback(async () => {
    try {
      setError(null);
      setLoading(true);
      const res = await fetch(`${API_URL}/api/products`, { cache: "no-store" });
      if (!res.ok) throw new Error(`HTTP ${res.status}: ${res.statusText}`);
      const data = await res.json();

      const normalized = data.map((p: any) => ({
        ...p,
        theme: { color: p.theme_color || "#6b7280", name: p.theme_name || "Default" },
        seo: {
          title: p.meta_title || "",
          description: p.meta_description || "",
          keywords: p.meta_keywords || "",
        },
        variants: p.variants?.map((v: any) => ({
          ...v,
          swatch: v.swatch || { hex_code: v.color?.hex || "#000000", image_url: "", label: v.color?.label || v.color || "" },
          inventory: v.inventory || { on_hand: v.stock_quantity || 0, reserved: 0 },
        })) || [],
        images: p.images?.map((img: any) => ({
          ...img,
          variant_id: img.variant_id || null,
        })) || [],
        sizes: p.sizes || [],
        translations: p.translations || [],
        faqs: p.faqs || [],
        category: p.category || { id: p.category_id || 0, name: p.category_name || "Uncategorized" },
      }));

      setProducts(normalized);
    } catch (err: any) {
      setError(err.message);
      console.error("Fetch error:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  const filteredProducts = useMemo(() => {
    return products.filter((product) => {
      const matchesSearch =
        product.base_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        product.sku.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesCategory =
        selectedCategory === "all" || product.category.name === selectedCategory;
      const matchesStatus =
        statusFilter === "all" ||
        (statusFilter === "active" && product.isactive === "Y") ||
        (statusFilter === "inactive" && product.isactive === "N");
      return matchesSearch && matchesCategory && matchesStatus;
    });
  }, [products, searchTerm, selectedCategory, statusFilter]);

  const paginatedProducts = useMemo(() => {
    return filteredProducts.slice((page - 1) * itemsPerPage, page * itemsPerPage);
  }, [filteredProducts, page]);

  const totalPages = Math.ceil(filteredProducts.length / itemsPerPage);
  const categories = useMemo(() => [...new Set(products.map((p) => p.category.name))], [products]);

  const toggleStatus = useCallback(async (product: Product) => {
    const newStatus = product.isactive === "Y" ? "N" : "Y";
    try {
      setLoading(true);
      const res = await fetch(`${API_URL}/api/products/${product.product_id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isactive: newStatus }),
      });
      if (!res.ok) throw new Error("Failed to update status");
      setProducts((prev) =>
        prev.map((p) =>
          p.product_id === product.product_id ? { ...p, isactive: newStatus } : p
        )
      );
      Swal.fire({
        title: "Success",
        text: "Product status updated",
        icon: "success",
        background: document.documentElement.classList.contains('dark') ? '#1f2937' : '#ffffff',
        color: document.documentElement.classList.contains('dark') ? '#ffffff' : '#000000',
      });
    } catch {
      Swal.fire({
        title: "Error",
        text: "Failed to update product status",
        icon: "error",
        background: document.documentElement.classList.contains('dark') ? '#1f2937' : '#ffffff',
        color: document.documentElement.classList.contains('dark') ? '#ffffff' : '#000000',
      });
    } finally {
      setLoading(false);
    }
  }, []);

  const handleDelete = useCallback(async (product: Product) => {
    const confirm = await Swal.fire({
      title: `Delete "${product.base_name}"?`,
      text: "This action cannot be undone.",
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Yes, delete it",
      confirmButtonColor: "#dc2626",
      cancelButtonText: "Cancel",
      background: document.documentElement.classList.contains('dark') ? '#1f2937' : '#ffffff',
      color: document.documentElement.classList.contains('dark') ? '#ffffff' : '#000000',
    });
    if (!confirm.isConfirmed) return;

    try {
      setLoading(true);
      const res = await fetch(`${API_URL}/api/products/${product.product_id}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("Failed to delete");
      setProducts((prev) => prev.filter((p) => p.product_id !== product.product_id));
      Swal.fire({
        title: "Deleted!",
        text: "Product has been deleted.",
        icon: "success",
        background: document.documentElement.classList.contains('dark') ? '#1f2937' : '#ffffff',
        color: document.documentElement.classList.contains('dark') ? '#ffffff' : '#000000',
      });
    } catch {
      Swal.fire({
        title: "Error",
        text: "Failed to delete product",
        icon: "error",
        background: document.documentElement.classList.contains('dark') ? '#1f2937' : '#ffffff',
        color: document.documentElement.classList.contains('dark') ? '#ffffff' : '#000000',
      });
    } finally {
      setLoading(false);
    }
  }, []);

  const handleEdit = useCallback((product: Product) => {
    setEditModal({
      isOpen: true,
      product: product,
    });
    setActionMenu(null);
  }, []);

  const handleSave = useCallback((updatedProduct: Product) => {
    setProducts(prev =>
      prev.map(p => p.product_id === updatedProduct.product_id ? updatedProduct : p)
    );
    setEditModal({ isOpen: false, product: null });
  }, []);






const handleFlash = useCallback((p: Product) => {
  router.push(`/admin/products/flash-discount?product_id=${p.product_id}`);
}, [router]);

  const handleShipping = useCallback((p: Product) => {
    Swal.fire({
      title: "Shipping Settings",
      text: `Configure shipping for: ${p.base_name} (Coming soon)`,
      icon: "info",
      confirmButtonText: "Close",
      background: document.documentElement.classList.contains('dark') ? '#1f2937' : '#ffffff',
      color: document.documentElement.classList.contains('dark') ? '#ffffff' : '#000000',
    });
  }, []);

  useEffect(() => {
    setPage(1);
  }, [searchTerm, selectedCategory, statusFilter]);

  if (loading) {
    return (
      <div className="p-6 bg-gray-50 dark:bg-gray-900 min-h-screen">
        <div className="animate-pulse">
          <div className="h-8 bg-gray-200 dark:bg-gray-700 rounded w-64 mb-6"></div>
          <div className="grid gap-4">
            {[...Array(6)].map((_, i) => (
              <div
                key={i}
                className="h-20 bg-gray-200 dark:bg-gray-700 rounded-lg"
              />
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 lg:p-6 bg-gray-50 dark:bg-gray-900 min-h-screen">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl lg:text-3xl font-bold text-gray-900 dark:text-white mb-2">
          Products Management
        </h1>
        <p className="text-gray-600 dark:text-gray-400">
          Manage your products, discounts, and inventory ({filteredProducts.length} products found)
        </p>
      </div>

      {error && (
        <div className="mb-6 p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
          <div className="text-red-700 dark:text-red-400 text-sm">
            <strong>Error:</strong> {error}
          </div>
          <button
            onClick={fetchProducts}
            className="mt-2 text-sm text-red-600 dark:text-red-400 hover:underline"
          >
            Try again
          </button>
        </div>
      )}

      {/* Filters */}
      <div className="bg-white dark:bg-gray-800 rounded-xl p-4 lg:p-6 shadow-sm border border-gray-200 dark:border-gray-700 mb-6">
        <div className="flex flex-col lg:flex-row gap-4 items-start lg:items-center justify-between">
          <div className="flex flex-col sm:flex-row gap-4 flex-1 w-full">
            {/* Search */}
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 h-4 w-4" />
              <input
                type="text"
                placeholder="Search by name or SKU..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10 pr-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg w-full bg-white dark:bg-gray-700 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:focus:ring-blue-600 transition-colors"
                aria-label="Search products by name or SKU"
              />
            </div>

            {/* Filters */}
            <div className="flex flex-col sm:flex-row gap-3 flex-shrink-0">
              <div className="relative">
                <select
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  className="appearance-none border border-gray-300 dark:border-gray-600 rounded-lg px-4 py-3 text-sm bg-white dark:bg-gray-700 text-gray-900 dark:text-white pr-10 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:focus:ring-blue-600 transition-colors"
                  aria-label="Filter by category"
                >
                  <option value="all">All Categories</option>
                  {categories.map((cat) => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>
                <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400 pointer-events-none" />
              </div>

              <div className="relative">
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="appearance-none border border-gray-300 dark:border-gray-600 rounded-lg px-4 py-3 text-sm bg-white dark:bg-gray-700 text-gray-900 dark:text-white pr-10 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:focus:ring-blue-600 transition-colors"
                  aria-label="Filter by status"
                >
                  <option value="all">All Status</option>
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                </select>
                <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400 pointer-events-none" />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Table Container */}
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden">
        {/* Desktop Table */}
        <div className="hidden lg:block overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 dark:bg-gray-700/50">
              <tr>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wider">
                  Product
                </th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wider">
                  Category
                </th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wider">
                  Theme
                </th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wider">
                  Price
                </th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wider">
                  Stock
                </th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-6 py-4 text-right text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
              {paginatedProducts.map((p) => {
                const primary = p.images.find((i) => i.is_primary === 1) || p.images[0];
                const totalStock = p.variants.reduce((sum, v) => sum + (v.inventory?.on_hand || 0), 0);
                const imgUrl = primary ? getImageUrl(primary.image_url) : null;

                return (
                  <tr key={p.product_id} className="hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-4">
                        {imgUrl ? (
                          <img
                            src={imgUrl}
                            alt={primary.alt_text}
                            className="h-14 w-14 rounded-lg object-cover border border-gray-200 dark:border-gray-600"
                            onError={(e) => {
                              (e.target as HTMLImageElement).src = '/no-image.png';
                            }}
                          />
                        ) : (
                          <div className="h-14 w-14 rounded-lg bg-gray-100 dark:bg-gray-600 flex items-center justify-center border border-gray-200 dark:border-gray-600">
                            <span className="text-xs text-gray-500 dark:text-gray-400">No Image</span>
                          </div>
                        )}
                        <div className="min-w-0 flex-1">
                          <div className="font-semibold text-gray-900 dark:text-white truncate max-w-xs">
                            {p.base_name}
                          </div>
                          <div className="text-sm text-gray-500 dark:text-gray-400 mt-1">{p.sku}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-300 border border-blue-200 dark:border-blue-800">
                        {p.category.name}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div
                          className="h-5 w-5 rounded-full border border-gray-300 dark:border-gray-600 shadow-sm"
                          style={{ backgroundColor: p.theme.color }}
                        />
                        <span className="text-sm text-gray-700 dark:text-gray-300 capitalize">
                          {p.theme.name.toLowerCase()}
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex flex-col">
                        {p.sale_price ? (
                          <>
                            <span className="text-green-600 dark:text-green-400 font-semibold">
                              ${p.sale_price}
                            </span>
                            <span className="text-gray-400 dark:text-gray-500 line-through text-sm">
                              ${p.base_price}
                            </span>
                          </>
                        ) : (
                          <span className="font-semibold text-gray-900 dark:text-white">
                            ${p.base_price}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium border ${
                        totalStock === 0
                          ? "bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-300 border-red-200 dark:border-red-800"
                          : totalStock < 10
                          ? "bg-orange-50 dark:bg-orange-900/20 text-orange-700 dark:text-orange-300 border-orange-200 dark:border-orange-800"
                          : "bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-300 border-green-200 dark:border-green-800"
                      }`}>
                        {totalStock} in stock
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <button
                        onClick={() => toggleStatus(p)}
                        className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium border transition-all hover:scale-105 ${
                          p.isactive === "Y"
                            ? "bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-300 border-green-200 dark:border-green-800 hover:bg-green-100 dark:hover:bg-green-900/30"
                            : "bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-300 border-red-200 dark:border-red-800 hover:bg-red-100 dark:hover:bg-red-900/30"
                        }`}
                        aria-label={`Toggle status to ${p.isactive === "Y" ? "inactive" : "active"}`}
                      >
                        {p.isactive === "Y" ? "Active" : "Inactive"}
                      </button>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="product-action-menu relative flex justify-end">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setActionMenu(actionMenu === p.product_id ? null : p.product_id);
                          }}
                          className="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
                          aria-label="Open actions menu"
                          aria-expanded={actionMenu === p.product_id}
                        >
                          <MoreVertical className="h-4 w-4" />
                        </button>

                        {actionMenu === p.product_id && (
                          <div
                            ref={el => (dropdownRefs.current[p.product_id] = el)}
                            className="absolute right-0 top-full mt-1 w-56 bg-white dark:bg-gray-800 rounded-xl shadow-lg border border-gray-200 dark:border-gray-700 z-50 overflow-hidden"
                            role="menu"
                          >
                            <div className="py-1">
                              <ProductPreview product={p} getImageUrl={getImageUrl} />
                              <ActionButton icon={<Edit className="h-4 w-4" />} text="Edit Product" onClick={() => handleEdit(p)} />
                              {/* <ActionButton icon={<Tag className="h-4 w-4" />} text="Add Discount" onClick={() => handleDiscount(p)} /> */}
                              <ActionButton icon={<Zap className="h-4 w-4" />} text="Flash Sale" onClick={() => handleFlash(p)} />
                              {/* <ActionButton icon={<Truck className="h-4 w-4" />} text="Shipping" onClick={() => handleShipping(p)} /> */}
                              <div className="border-t border-gray-200 dark:border-gray-600 my-1" />
                              <ActionButton
                                icon={<Trash2 className="h-4 w-4" />}
                                text="Delete Product"
                                danger
                                onClick={() => handleDelete(p)}
                              />
                            </div>
                          </div>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Mobile Cards */}
        <div className="lg:hidden">
          {paginatedProducts.map((p) => {
            const primary = p.images.find((i) => i.is_primary === 1) || p.images[0];
            const totalStock = p.variants.reduce((sum, v) => sum + (v.inventory?.on_hand || 0), 0);
            const imgUrl = primary ? getImageUrl(primary.image_url) : null;

            return (
              <div key={p.product_id} className="p-4 border-b border-gray-200 dark:border-gray-700 last:border-b-0">
                <div className="flex items-start justify-between">
                  <div className="flex items-start space-x-3 flex-1 min-w-0">
                    {imgUrl ? (
                      <img
                        src={imgUrl}
                        alt={primary.alt_text}
                        className="h-14 w-14 rounded-lg object-cover border border-gray-200 dark:border-gray-600 flex-shrink-0"
                      />
                    ) : (
                      <div className="h-14 w-14 rounded-lg bg-gray-100 dark:bg-gray-600 flex items-center justify-center border border-gray-200 dark:border-gray-600 flex-shrink-0">
                        <span className="text-xs text-gray-500 dark:text-gray-400">No Image</span>
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <h3 className="font-semibold text-gray-900 dark:text-white truncate">
                        {p.base_name}
                      </h3>
                      <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">{p.sku}</p>
                      <div className="flex flex-wrap gap-2 mt-2">
                        <span className="inline-flex items-center px-2 py-1 rounded-full text-xs bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-300">
                          {p.category.name}
                        </span>
                        <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs ${
                          totalStock === 0
                            ? "bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-300"
                            : totalStock < 10
                            ? "bg-orange-100 dark:bg-orange-900/30 text-orange-800 dark:text-orange-300"
                            : "bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300"
                        }`}>
                          {totalStock} stock
                        </span>
                        <button
                          onClick={() => toggleStatus(p)}
                          className={`inline-flex items-center px-2 py-1 rounded-full text-xs ${
                            p.isactive === "Y"
                              ? "bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300"
                              : "bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-300"
                          }`}
                          aria-label={`Toggle status to ${p.isactive === "Y" ? "inactive" : "active"}`}
                        >
                          {p.isactive === "Y" ? "Active" : "Inactive"}
                        </button>
                      </div>
                      <div className="mt-2">
                        {p.sale_price ? (
                          <div className="flex items-center gap-2">
                            <span className="text-green-600 dark:text-green-400 font-semibold">
                              ${p.sale_price}
                            </span>
                            <span className="text-gray-400 dark:text-gray-500 line-through text-sm">
                              ${p.base_price}
                            </span>
                          </div>
                        ) : (
                          <span className="font-semibold text-gray-900 dark:text-white">${p.base_price}</span>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="product-action-menu relative flex-shrink-0">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setActionMenu(actionMenu === p.product_id ? null : p.product_id);
                      }}
                      className="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
                      aria-label="Open actions menu"
                      aria-expanded={actionMenu === p.product_id}
                    >
                      <MoreVertical className="h-4 w-4" />
                    </button>
                    {actionMenu === p.product_id && (
                      <div className="absolute right-0 top-full mt-1 w-48 bg-white dark:bg-gray-800 rounded-xl shadow-lg border border-gray-200 dark:border-gray-700 z-50" role="menu">
                        <div className="py-1">
                          <ProductPreview product={p} getImageUrl={getImageUrl} />
                          <ActionButton icon={<Edit className="h-4 w-4" />} text="Edit" onClick={() => handleEdit(p)} />
                          {/* <ActionButton icon={<Tag className="h-4 w-4" />} text="Discount" onClick={() => handleDiscount(p)} /> */}
                          <ActionButton icon={<Zap className="h-4 w-4" />} text="Flash Sale" onClick={() => handleFlash(p)} />
                          <ActionButton icon={<Truck className="h-4 w-4" />} text="Shipping" onClick={() => handleShipping(p)} />
                          <div className="border-t border-gray-200 dark:border-gray-600 my-1" />
                          <ActionButton
                            icon={<Trash2 className="h-4 w-4" />}
                            text="Delete"
                            danger
                            onClick={() => handleDelete(p)}
                          />
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {paginatedProducts.length === 0 && (
          <div className="text-center py-16">
            <div className="text-gray-400 dark:text-gray-500 text-lg mb-2">No products found</div>
            <div className="text-sm text-gray-500 dark:text-gray-400">
              {products.length === 0 ? 'No products available' : 'Try adjusting your search or filters'}
            </div>
          </div>
        )}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex flex-col sm:flex-row justify-between items-center gap-4 mt-6 px-2">
          <div className="text-sm text-gray-500 dark:text-gray-400">
            Showing {((page - 1) * itemsPerPage) + 1} to {Math.min(page * itemsPerPage, filteredProducts.length)} of {filteredProducts.length} products
          </div>
          <div className="flex items-center gap-2">
            <button
              disabled={page === 1}
              onClick={() => setPage(p => p - 1)}
              className="flex items-center gap-1 px-4 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
              aria-label="Previous page"
            >
              <ChevronLeft className="h-4 w-4" />
              Previous
            </button>
            <div className="flex items-center gap-1">
              {Array.from({ length: totalPages }, (_, i) => i + 1)
                .filter(p => p === 1 || p === totalPages || (p >= page - 1 && p <= page + 1))
                .map((p, index, array) => (
                  <div key={p} className="flex items-center">
                    {index > 0 && p - array[index - 1] > 1 && (
                      <span className="px-2 text-gray-400">...</span>
                    )}
                    <button
                      onClick={() => setPage(p)}
                      className={`px-3 py-1 text-sm rounded ${
                        page === p
                          ? "bg-blue-600 text-white"
                          : "text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700"
                      } transition-colors`}
                      aria-label={`Go to page ${p}`}
                      aria-current={page === p ? "page" : undefined}
                    >
                      {p}
                    </button>
                  </div>
                ))}
            </div>
            <button
              disabled={page === totalPages}
              onClick={() => setPage(p => p + 1)}
              className="flex items-center gap-1 px-4 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
              aria-label="Next page"
            >
              Next
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {editModal.product && (
        <EditModal
          product={editModal.product}
          isOpen={editModal.isOpen}
          onClose={() => setEditModal({ isOpen: false, product: null })}
          onSave={handleSave}
          categories={categories}
        />
      )}
    </div>
  );
}