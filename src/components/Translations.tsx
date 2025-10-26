import { useEffect, useState, useCallback } from "react";
import dynamic from "next/dynamic";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Loader2, Languages, Save } from "lucide-react";

// Simple Types
interface Language {
  language_id: number;
  code: string;
  name: string;
  is_active: boolean;
}

interface Translation {
  languageId: string;
  languageCode: string;
  content: string;
}

interface AboutUsContent {
  en: string;
  translations: Translation[];
}

interface TranslationsProps {
  allContent: AboutUsContent;
  setAllContent: React.Dispatch<React.SetStateAction<AboutUsContent>>;
  onTranslationUpdate: (languageCode: string, content: string, languageId: string) => void;
}

// Mock languages for testing
const MOCK_LANGUAGES: Language[] = [
  { language_id: 2, code: 'ar', name: 'Arabic', is_active: true },
  { language_id: 3, code: 'fr', name: 'French', is_active: true },
  { language_id: 4, code: 'es', name: 'Spanish', is_active: true },
  { language_id: 5, code: 'de', name: 'German', is_active: true },
];

// Dynamically import Tiptap editor
const TiptapEditor = dynamic(() => import("@/components/TiptapEditor"), {
  ssr: false,
  loading: () => (
    <div className="flex items-center justify-center py-12 text-muted-foreground">
      <Loader2 className="h-5 w-5 animate-spin mr-2" /> Loading editor...
    </div>
  ),
});

const Translations = ({ 
  allContent, 
  setAllContent,
  onTranslationUpdate 
}: TranslationsProps) => {
  const [languages, setLanguages] = useState<Language[]>([]);
  const [selectedLang, setSelectedLang] = useState<Language | null>(null);
  const [currentTranslation, setCurrentTranslation] = useState<string>("");
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  // Initialize with mock languages
  useEffect(() => {
    setLanguages(MOCK_LANGUAGES);
  }, []);

  // Helper function to get translation content
  const getTranslationContent = (languageCode: string): string => {
    const translation = allContent.translations.find(t => t.languageCode === languageCode);
    return translation?.content || "";
  };

  // Handle language selection
  const handleLanguageSelect = (code: string) => {
    const lang = languages.find((l) => l.code === code);
    if (!lang) return;

    const existingContent = getTranslationContent(code);
    
    setSelectedLang(lang);
    setCurrentTranslation(existingContent);
    setOpen(true);
  };

  // Handle editor change
  const handleEditorChange = useCallback((content: string) => {
    setCurrentTranslation(content);
  }, []);

  // Save translation
  const handleSaveTranslation = async () => {
    if (!selectedLang) return;

    try {
      setSaving(true);
      
      // Update via parent function
      onTranslationUpdate(selectedLang.code, currentTranslation, selectedLang.language_id.toString());
      
      setOpen(false);
      setSelectedLang(null);
      setCurrentTranslation("");
    } catch (error) {
      console.error("Error saving translation:", error);
    } finally {
      setSaving(false);
    }
  };

  // Close modal
  const handleCloseModal = () => {
    setOpen(false);
    setSelectedLang(null);
    setCurrentTranslation("");
  };

  // Get content stats
  const getContentStats = (content: string) => {
    const cleanContent = content.replace(/<[^>]*>/g, '');
    return {
      characters: cleanContent.length,
      words: cleanContent.trim().split(/\s+/).filter(word => word.length > 0).length
    };
  };

  // Get languages with content
  const languagesWithContent = languages.filter(lang => {
    const content = getTranslationContent(lang.code);
    return content && content.trim().length > 0;
  });

  return (
    <div className="p-6 space-y-6 border rounded-lg bg-card">
      {/* Header */}
      <div className="flex items-center gap-2">
        <Languages className="h-5 w-5 text-primary" />
        <div>
          <h2 className="text-xl font-semibold text-foreground">Translations</h2>
          <p className="text-sm text-muted-foreground">
            {languagesWithContent.length} language{languagesWithContent.length !== 1 ? 's' : ''} with content
          </p>
        </div>
      </div>

      {/* Language Selection */}
      <div className="space-y-4">
        <Label htmlFor="language-select" className="block text-sm font-medium text-foreground">
          Select Language to Translate
        </Label>
        
        <Select onValueChange={handleLanguageSelect}>
          <SelectTrigger id="language-select" className="w-full">
            <SelectValue placeholder="Choose a language..." />
          </SelectTrigger>
          <SelectContent>
            {languages.map((lang) => {
              const content = getTranslationContent(lang.code);
              const stats = content ? getContentStats(content) : null;
              
              return (
                <SelectItem 
                  key={lang.code} 
                  value={lang.code}
                  className="py-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-foreground">{lang.name} ({lang.code.toUpperCase()})</span>
                    {content && (
                      <span className="text-xs text-green-600 dark:text-green-400 ml-2">
                        ✓ Translated
                      </span>
                    )}
                  </div>
                  {stats && (
                    <div className="text-xs text-muted-foreground mt-1">
                      {stats.words} words, {stats.characters} chars
                    </div>
                  )}
                </SelectItem>
              );
            })}
          </SelectContent>
        </Select>
      </div>

      {/* Quick Preview */}
      {languagesWithContent.length > 0 && (
        <div className="space-y-4">
          <Label className="block text-sm font-medium text-foreground">
            Existing Translations
          </Label>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {languagesWithContent.map((lang) => {
              const content = getTranslationContent(lang.code);
              const stats = getContentStats(content);
              const preview = content.replace(/<[^>]*>/g, '').substring(0, 80);
              
              return (
                <div 
                  key={lang.code}
                  className="p-3 border rounded-lg bg-muted/50 hover:bg-muted cursor-pointer transition-colors"
                  onClick={() => handleLanguageSelect(lang.code)}
                >
                  <div className="flex items-center gap-2 mb-2">
                    <span className="font-medium text-sm text-foreground">{lang.name}</span>
                    <span className="text-xs text-muted-foreground ml-auto">
                      {lang.code.toUpperCase()}
                    </span>
                  </div>
                  <div className="text-xs text-muted-foreground space-y-1">
                    <div className="line-clamp-2">{preview}...</div>
                    <div className="flex justify-between text-xs">
                      <span>{stats.words} words</span>
                      <span>{stats.characters} chars</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Translation Editor Modal */}
      <Dialog open={open} onOpenChange={handleCloseModal}>
        <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-foreground">
              {selectedLang ? `Translate to ${selectedLang.name}` : 'Translation'}
            </DialogTitle>
            <DialogDescription className="text-muted-foreground">
              {selectedLang && `Editing ${selectedLang.name} translation`}
            </DialogDescription>
          </DialogHeader>

          <div className="min-h-[400px]">
            {selectedLang && (
              <TiptapEditor
                content={currentTranslation}
                onChange={handleEditorChange}
                placeholder={`Translate your content to ${selectedLang.name}...`}
              />
            )}
          </div>

          <div className="flex justify-between items-center pt-4 border-t">
            <div className="text-sm text-muted-foreground">
              {currentTranslation ? (
                <>
                  <span className="font-medium">{getContentStats(currentTranslation).characters}</span> characters •{" "}
                  <span className="font-medium">{getContentStats(currentTranslation).words}</span> words
                </>
              ) : (
                "Start typing your translation..."
              )}
            </div>
            
            <div className="flex gap-2">
              <Button 
                variant="outline" 
                onClick={handleCloseModal}
                disabled={saving}
              >
                Cancel
              </Button>
              <Button 
                onClick={handleSaveTranslation} 
                disabled={saving || !selectedLang}
              >
                {saving ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin mr-1" />
                    Saving...
                  </>
                ) : (
                  <>
                    <Save className="h-4 w-4 mr-1" />
                    Save Translation
                  </>
                )}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Translations;