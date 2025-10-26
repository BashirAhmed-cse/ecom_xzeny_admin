"use client";

import { useEffect, useState, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Plus, Palette, Trash2, Edit, Check, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { toast, Toaster } from "react-hot-toast";
import Swal from "sweetalert2";


interface Color {
  id: number;
  name: string;
  hex_value: string; // Made required for consistency
  is_active: "active" | "inactive"; // Stricter typing
}

const ColorsPage = () => {
  const [colors, setColors] = useState<Color[]>([]);
  const [newColor, setNewColor] = useState("");
  const [hexValue, setHexValue] = useState("#3b82f6");
  const [loading, setLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState<{ [key: string]: boolean }>({});
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editName, setEditName] = useState("");
  const [editHex, setEditHex] = useState("");
  const API_URL = process.env.NEXT_PUBLIC_API_URL;

  // Utility for API requests
  const apiRequest = async (url: string, method: string, body?: any, successMessage?: string) => {
    try {
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: body ? JSON.stringify(body) : undefined,
      });
      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.error || `Failed to ${method.toLowerCase()} color`);
      }
      if (successMessage) toast.success(successMessage);
      return res;
    } catch (err) {
      console.error(err);
      toast.error(err.message || "An error occurred.");
      throw err;
    }
  };

  // Fetch all colors
  const fetchColors = async () => {
    if (!API_URL) {
      toast.error("API URL is not configured.");
      return;
    }
    setLoading(true);
    try {
      const res = await apiRequest(`${API_URL}/api/settings/colors`, "GET");
      const data = await res.json();
      setColors(data);
    } finally {
      setLoading(false);
    }
  };

  // Add new color
  const handleAddColor = async () => {
    if (!newColor.trim()) return toast.error("Please enter a color name.");
    if (!/^#[0-9A-Fa-f]{6}$/.test(hexValue)) return toast.error("Invalid hex color format.");
    setActionLoading((prev) => ({ ...prev, add: true }));
    try {
      await apiRequest(
        `${API_URL}/api/settings/colors`,
        "POST",
        { name: newColor.trim(), hex_value: hexValue },
        "Color added successfully!"
      );
      setNewColor("");
      setHexValue("#3b82f6");
      fetchColors();
    } finally {
      setActionLoading((prev) => ({ ...prev, add: false }));
    }
  };


// Delete color
const handleDeleteColor = async (colorId: number) => {
  const result = await Swal.fire({
    title: "Are you sure?",
    text: "This color will be permanently deleted!",
    icon: "warning",
    showCancelButton: true,
    confirmButtonColor: "#d33",
    cancelButtonColor: "#3085d6",
    confirmButtonText: "Yes, delete it!",
    cancelButtonText: "Cancel",
  });

  if (!result.isConfirmed) return;

  setActionLoading((prev) => ({ ...prev, [colorId]: true }));

  try {
    await apiRequest(
      `${API_URL}/api/settings/colors/${colorId}`,
      "DELETE",
      undefined,
      undefined // disable toast
    );

    Swal.fire({
      icon: "success",
      title: "Deleted!",
      text: "The color has been deleted successfully.",
      timer: 1500,
      showConfirmButton: false,
    });

    fetchColors();
  } catch (err) {
    Swal.fire({
      icon: "error",
      title: "Error",
      text: err.message || "Something went wrong while deleting.",
    });
  } finally {
    setActionLoading((prev) => ({ ...prev, [colorId]: false }));
  }
};


  // Start editing
  const startEditing = (color: Color) => {
    setEditingId(color.id);
    setEditName(color.name);
    setEditHex(color.hex_value);
  };

  // Cancel editing
  const cancelEditing = () => {
    setEditingId(null);
    setEditName("");
    setEditHex("#3b82f6");
  };

  // Save edited color
  const handleSaveEdit = async (colorId: number) => {
    if (!editName.trim()) return toast.error("Please enter a color name.");
    if (!/^#[0-9A-Fa-f]{6}$/.test(editHex)) return toast.error("Invalid hex color format.");
    setActionLoading((prev) => ({ ...prev, [colorId]: true }));
    try {
      await apiRequest(
        `${API_URL}/api/settings/colors/${colorId}`,
        "PUT",
        { name: editName.trim(), hex_value: editHex },
        "Color updated successfully!"
      );
      setEditingId(null);
      setEditName("");
      setEditHex("#3b82f6");
      fetchColors();
    } finally {
      setActionLoading((prev) => ({ ...prev, [colorId]: false }));
    }
  };

  // Toggle color status
  const toggleColorStatus = async (colorId: number, currentStatus: "active" | "inactive") => {
    setActionLoading((prev) => ({ ...prev, [colorId]: true }));
    try {
      await apiRequest(
        `${API_URL}/api/settings/colors/${colorId}`,
        "PUT",
        { is_active: currentStatus === "active" ? "inactive" : "active" },
        `Color marked as ${currentStatus === "active" ? "inactive" : "active"}!`
      );
      fetchColors();
    } finally {
      setActionLoading((prev) => ({ ...prev, [colorId]: false }));
    }
  };

  useEffect(() => {
    fetchColors();
  }, []);

  // Memoize color list rendering
  const colorList = useMemo(() => {
    return colors.map((color) => (
      <div
        key={color.id}
        className="flex items-center justify-between p-4 border rounded-lg bg-card hover:bg-accent/50 transition-colors"
      >
        <div className="flex items-center gap-3 flex-1">
          <div
            className="w-10 h-10 rounded-lg border-2 shadow-sm"
            style={{ backgroundColor: color.hex_value || "#ccc" }}
            aria-label={`Color preview for ${color.name}`}
          />
          {editingId === color.id ? (
            <div className="flex-1 space-y-2">
              <Input
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                className="h-8 text-sm"
                aria-label="Edit color name"
              />
              <div className="flex gap-2">
                <Input
                  type="color"
                  value={editHex}
                  onChange={(e) => setEditHex(e.target.value)}
                  className="w-8 h-8 p-1"
                  aria-label="Edit color value"
                />
                <Input
                  value={editHex}
                  onChange={(e) => setEditHex(e.target.value)}
                  className="h-8 text-sm flex-1"
                  aria-label="Edit hex value"
                />
              </div>
            </div>
          ) : (
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <p className="font-medium">{color.name}</p>
                <Badge
                  variant={color.is_active === "active" ? "default" : "secondary"}
                  className="cursor-pointer"
                  onClick={() => toggleColorStatus(color.id, color.is_active)}
                >
                  {color.is_active === "active" ? "Active" : "Inactive"}
                </Badge>
              </div>
              <p className="text-sm text-muted-foreground font-mono">{color.hex_value}</p>
            </div>
          )}
        </div>
        <div className="flex items-center gap-1">
          {editingId === color.id ? (
            <>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => handleSaveEdit(color.id)}
                disabled={actionLoading[color.id]}
                className="h-8 w-8 p-0 text-green-600 hover:text-green-700 hover:bg-green-50"
                aria-label={`Save changes for ${color.name}`}
              >
                <Check className="h-4 w-4" />
              </Button>
              <Button
                size="sm"
                variant="ghost"
                onClick={cancelEditing}
                className="h-8 w-8 p-0 text-red-600 hover:text-red-700 hover:bg-red-50"
                aria-label={`Cancel editing ${color.name}`}
              >
                <X className="h-4 w-4" />
              </Button>
            </>
          ) : (
            <>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => startEditing(color)}
                disabled={actionLoading[color.id]}
                className="h-8 w-8 p-0"
                aria-label={`Edit color ${color.name}`}
              >
                <Edit className="h-4 w-4" />
              </Button>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => handleDeleteColor(color.id)}
                disabled={actionLoading[color.id]}
                className="h-8 w-8 p-0 text-red-600 hover:text-red-700 hover:bg-red-50"
                aria-label={`Delete color ${color.name}`}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </>
          )}
        </div>
      </div>
    ));
  }, [colors, editingId, editName, editHex, actionLoading]);

  return (
    <div className="container mx-auto py-6 space-y-6">
      <Toaster position="top-right" />
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight flex items-center gap-2">
            <Palette className="h-8 w-8" />
            Color Management
          </h1>
          <p className="text-muted-foreground mt-2">
            Manage your product colors and their visual representations
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Add Color Card */}
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Plus className="h-5 w-5" />
              Add New Color
            </CardTitle>
            <CardDescription>Create a new color for your products</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <label htmlFor="color-name" className="text-sm font-medium">
                Color Name
              </label>
              <Input
                id="color-name"
                placeholder="e.g., Midnight Blue"
                value={newColor}
                onChange={(e) => setNewColor(e.target.value)}
                onKeyPress={(e) => e.key === "Enter" && handleAddColor()}
                aria-label="New color name"
              />
            </div>
            <div className="space-y-2">
              <label htmlFor="color-hex" className="text-sm font-medium">
                Color Value
              </label>
              <div className="flex gap-2">
                <Input
                  id="color-hex"
                  type="color"
                  value={hexValue}
                  onChange={(e) => setHexValue(e.target.value)}
                  className="w-16 p-1 h-10"
                  aria-label="New color value"
                />
                <Input
                  value={hexValue}
                  onChange={(e) => setHexValue(e.target.value)}
                  placeholder="#3b82f6"
                  className="flex-1"
                  aria-label="New hex value"
                />
              </div>
            </div>
            <Button
              onClick={handleAddColor}
              disabled={actionLoading.add || !newColor.trim()}
              className="w-full"
            >
              {actionLoading.add ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-current mr-2" />
                  Adding Color...
                </>
              ) : (
                <>
                  <Plus className="h-4 w-4 mr-2" />
                  Add Color
                </>
              )}
            </Button>
          </CardContent>
        </Card>

        {/* Colors List */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Available Colors</CardTitle>
            <CardDescription>
              {colors.length} color{colors.length !== 1 ? "s" : ""} available in your store
            </CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="text-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto" />
                <p>Loading colors...</p>
              </div>
            ) : colors.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <Palette className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p>No colors found. Add your first color to get started.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">{colorList}</div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default ColorsPage;