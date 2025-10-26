"use client";

import { useState, useEffect, useRef } from "react";
import { ArrowLeft, Upload, Plus, X, Copy, CheckCheck, Search, Hash } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

const KeywordInput = ({ keywords, onAddKeyword, onRemoveKeyword }: { 
  keywords: string[]; 
  onAddKeyword: (keyword: string) => void; 
  onRemoveKeyword: (index: number) => void; 
}) => {
     const [inputValue, setInputValue] = useState("");
    
      const handleAddKeyword = () => {
        const keyword = inputValue.trim();
        if (keyword && !keywords.includes(keyword)) {
          onAddKeyword(keyword);
          setInputValue("");
        }
      };
    
      const handleKeyPress = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          handleAddKeyword();
        }
      };
  return (
   <div className="space-y-3">
      <div className="flex gap-2">
        <div className="flex-1 relative">
          <Hash className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Add keyword..."
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyPress={handleKeyPress}
            className="pl-9"
          />
        </div>
        <Button type="button" onClick={handleAddKeyword} variant="outline" size="sm">
          Add
        </Button>
      </div>
      
      {keywords.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {keywords.map((keyword, index) => (
            <Badge key={index} variant="secondary" className="flex items-center gap-1">
              {keyword}
              <button
                type="button"
                onClick={() => onRemoveKeyword(index)}
                className="hover:text-destructive"
              >
                <X className="h-3 w-3" />
              </button>
            </Badge>
          ))}
        </div>
      )}
    </div>
  )
}

export default KeywordInput
