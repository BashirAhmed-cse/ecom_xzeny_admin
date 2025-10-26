"use client";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Search, Upload, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";

interface SEOPreviewProps {
  color: string;
  previews: string[];
  onUpload: (files: FileList) => void;
  onRemove: (index: number) => void;
}

export function SEOPreview({ title, description, url }: { title: string; description: string; url: string }) {
  return (
    <div className="space-y-3 p-4 border rounded-lg bg-muted/30">
    <div className="flex items-center gap-2">
      <Search className="h-4 w-4 text-muted-foreground" />
      <h4 className="text-sm font-medium">SEO Preview</h4>
    </div>
    
    <div className="space-y-2">
      <div className="text-blue-600 text-sm truncate hover:underline cursor-pointer">
        {url || "yourdomain.com/products/..."}
      </div>
      <div className="text-lg text-blue-800 font-medium truncate">
        {title || "Your meta title will appear here"}
      </div>
      <div className="text-sm text-gray-600 line-clamp-2">
        {description || "Your meta description will appear here. Make it compelling to improve click-through rates."}
      </div>
    </div>
    
    <div className="flex items-center gap-2 text-xs text-muted-foreground">
      <Badge variant={title.length <= 60 ? "default" : "destructive"} className="text-xs">
        Title: {title.length}/60
      </Badge>
      <Badge variant={description.length <= 160 ? "default" : "destructive"} className="text-xs">
        Desc: {description.length}/160
      </Badge>
    </div>
  </div>
  );
}