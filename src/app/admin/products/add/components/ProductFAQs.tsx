// components/ProductFAQs.tsx
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { X, Plus, HelpCircle, Globe, Languages } from "lucide-react";
import { useState } from "react";
import { toast } from "react-hot-toast";

interface FAQ {
  id: number | string;
  question: string;
  answer: string;
  translations?: Record<string, { question: string; answer: string }>;
}

interface Language {
  code: string;
  name: string;
}

interface ProductFAQsProps {
  faqs: FAQ[];
  onFaqsChange: (faqs: FAQ[]) => void;
  onAddFaq?: (faq: { question: string; answer: string; translations?: Record<string, { question: string; answer: string }> }) => Promise<void>;
  addingFaq?: boolean;
  languages?: Language[];
  enableTranslations?: boolean;
}

export default function ProductFAQs({
  faqs,
  onFaqsChange,
  onAddFaq,
  addingFaq = false,
  languages = [],
  enableTranslations = false
}: ProductFAQsProps) {
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isTranslateModalOpen, setIsTranslateModalOpen] = useState(false);
  const [translatingFaq, setTranslatingFaq] = useState<FAQ | null>(null);
  const [newQuestion, setNewQuestion] = useState("");
  const [newAnswer, setNewAnswer] = useState("");
  const [faqTranslations, setFaqTranslations] = useState<Record<string, { question: string; answer: string }>>({});
  const [variantTranslations, setVariantTranslations] = useState<Record<string, { question: string; answer: string }>>({});
  const [selectedLanguage, setSelectedLanguage] = useState<string>("");

  // Handle translation change for new FAQ
  const handleTranslationChange = (langCode: string, field: 'question' | 'answer', value: string) => {
    setFaqTranslations(prev => ({
      ...prev,
      [langCode]: {
        ...prev[langCode],
        [field]: value
      }
    }));
  };

  // Handle translation change for existing FAQ
  const handleVariantTranslationChange = (langCode: string, field: 'question' | 'answer', value: string) => {
    setVariantTranslations(prev => ({
      ...prev,
      [langCode]: {
        ...prev[langCode],
        [field]: value
      }
    }));
  };

  // Reset modal form
  const resetModalForm = () => {
    setNewQuestion("");
    setNewAnswer("");
    setFaqTranslations({});
    setSelectedLanguage("");
  };

  // Open translate modal for a FAQ
  const openTranslateModal = (faq: FAQ) => {
    setTranslatingFaq(faq);
    
    // Pre-populate existing translations
    const existingTranslations: Record<string, { question: string; answer: string }> = {};
    if (faq.translations) {
      Object.entries(faq.translations).forEach(([langCode, translation]) => {
        existingTranslations[langCode] = {
          question: translation.question || '',
          answer: translation.answer || ''
        };
      });
    }
    setVariantTranslations(existingTranslations);
    setSelectedLanguage("");
    setIsTranslateModalOpen(true);
  };

  // Save translations for a FAQ
  const saveVariantTranslations = () => {
    if (!translatingFaq) return;

    const translations: Record<string, { question: string; answer: string }> = {};
    Object.entries(variantTranslations).forEach(([langCode, translation]) => {
      if (translation.question.trim() || translation.answer.trim()) {
        translations[langCode] = {
          question: translation.question.trim(),
          answer: translation.answer.trim()
        };
      }
    });

    onFaqsChange(
      faqs.map(faq =>
        faq.id === translatingFaq.id 
          ? { ...faq, translations }
          : faq
      )
    );

    setIsTranslateModalOpen(false);
    setTranslatingFaq(null);
    setVariantTranslations({});
    setSelectedLanguage("");
  };

  // Handle adding new FAQ
  const handleAddFAQ = async () => {
    const trimmedQuestion = newQuestion.trim();
    const trimmedAnswer = newAnswer.trim();

    if (!trimmedQuestion) {
      toast.error("Please enter a question.");
      return;
    }
    if (!trimmedAnswer) {
      toast.error("Please enter an answer.");
      return;
    }

    try {
      const faqData: { question: string; answer: string; translations?: Record<string, { question: string; answer: string }> } = {
        question: trimmedQuestion,
        answer: trimmedAnswer
      };

      // Add translations if enabled and provided
      if (enableTranslations && Object.keys(faqTranslations).length > 0) {
        const translations: Record<string, { question: string; answer: string }> = {};
        Object.entries(faqTranslations).forEach(([langCode, translation]) => {
          if (translation?.question?.trim() || translation?.answer?.trim()) {
            translations[langCode] = {
              question: translation.question?.trim() || '',
              answer: translation.answer?.trim() || ''
            };
          }
        });
        if (Object.keys(translations).length > 0) {
          faqData.translations = translations;
        }
      }

      if (onAddFaq) {
        // If onAddFaq is provided, save to backend
        await onAddFaq(faqData);
      } else {
        // Otherwise create temporary FAQ
        const tempId = `faq-${Date.now()}`;
        onFaqsChange([
          ...faqs,
          {
            id: tempId,
            question: trimmedQuestion,
            answer: trimmedAnswer,
            translations: faqData.translations || {}
          }
        ]);
      }

      // Reset form and close modal
      resetModalForm();
      setIsAddModalOpen(false);
    } catch (error) {
      // Error handled by parent or toast
    }
  };

  // Remove FAQ
  const handleFaqRemove = (faqId: number | string) => {
    onFaqsChange(faqs.filter(faq => faq.id !== faqId));
  };

  // Update FAQ field
  const updateFaq = (faqId: number | string, field: keyof FAQ, value: any) => {
    onFaqsChange(
      faqs.map(faq =>
        faq.id === faqId ? { ...faq, [field]: value } : faq
      )
    );
  };

  // Get display text for FAQ (with translation fallback)
  const getFaqDisplayText = (faq: FAQ, field: 'question' | 'answer', langCode: string = "en") => {
    if (faq.translations?.[langCode]?.[field]) {
      return faq.translations[langCode][field];
    }
    return faq[field];
  };

  // Get available languages for translation (excluding English)
  const availableLanguages = languages.filter(lang => lang.code !== 'en');

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <HelpCircle className="w-5 h-5" />
          Product FAQs
          {enableTranslations && languages.length > 0 && (
            <Badge variant="outline" className="ml-2">
              <Globe className="w-3 h-3 mr-1" />
              Multi-language
            </Badge>
          )}
        </CardTitle>
        <CardDescription>
          Manage frequently asked questions for your product{enableTranslations && " with translations"}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Available FAQs Section */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <Label className="text-base font-medium">
              FAQs ({faqs.length})
            </Label>
            <Dialog open={isAddModalOpen} onOpenChange={setIsAddModalOpen}>
              <DialogTrigger asChild>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="flex items-center gap-2"
                >
                  <Plus className="w-4 h-4" />
                  Add FAQ
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-2xl">
                <DialogHeader>
                  <DialogTitle className="flex items-center gap-2">
                    <HelpCircle className="w-5 h-5" />
                    Add New FAQ
                  </DialogTitle>
                  <DialogDescription>
                    Create a new frequently asked question{enableTranslations && " with translations"}
                  </DialogDescription>
                </DialogHeader>

                {/* Add FAQ Form in Modal */}
                <div className="space-y-4 py-4">
                  <div className="space-y-2">
                    <Label htmlFor="new-faq-question" className="text-sm">
                      Question *
                    </Label>
                    <Input
                      id="new-faq-question"
                      placeholder="e.g., What materials are used in this product?"
                      value={newQuestion}
                      onChange={(e) => setNewQuestion(e.target.value)}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="new-faq-answer" className="text-sm">
                      Answer *
                    </Label>
                    <Textarea
                      id="new-faq-answer"
                      placeholder="e.g., This product is made from 100% organic cotton..."
                      value={newAnswer}
                      onChange={(e) => setNewAnswer(e.target.value)}
                      rows={4}
                    />
                  </div>

                  {/* Translations for New FAQ */}
                  {enableTranslations && availableLanguages.length > 0 && (
                    <div className="space-y-4 pt-4 border-t">
                      <Label className="text-sm font-medium flex items-center gap-2">
                        <Globe className="w-4 h-4" />
                        FAQ Translations
                      </Label>
                      
                      {/* Language Selector */}
                      <div className="space-y-2">
                        <Label htmlFor="translation-language" className="text-sm">
                          Select Language to Translate
                        </Label>
                        <Select value={selectedLanguage} onValueChange={setSelectedLanguage}>
                          <SelectTrigger>
                            <SelectValue placeholder="Choose a language..." />
                          </SelectTrigger>
                          <SelectContent>
                            {availableLanguages.map(lang => (
                              <SelectItem key={lang.code} value={lang.code}>
                                {lang.name} ({lang.code.toUpperCase()})
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>

                      {/* Translation Input Fields (Only show when language is selected) */}
                      {selectedLanguage && (
                        <div className="space-y-3 p-3 border rounded-lg bg-muted/5">
                          <div className="flex items-center gap-2 mb-2">
                            <Badge variant="secondary" className="text-xs">
                              {selectedLanguage.toUpperCase()}
                            </Badge>
                            <span className="text-sm font-medium">
                              {availableLanguages.find(lang => lang.code === selectedLanguage)?.name}
                            </span>
                          </div>
                          
                          <div className="space-y-2">
                            <Label htmlFor={`faq-translation-question-${selectedLanguage}`} className="text-xs">
                              Question Translation
                              <span className="text-xs text-muted-foreground ml-2">
                                Optional
                              </span>
                            </Label>
                            <Input
                              id={`faq-translation-question-${selectedLanguage}`}
                              placeholder={`Question in ${availableLanguages.find(lang => lang.code === selectedLanguage)?.name}`}
                              value={faqTranslations[selectedLanguage]?.question || ''}
                              onChange={(e) => handleTranslationChange(selectedLanguage, 'question', e.target.value)}
                              className="text-sm"
                            />
                          </div>

                          <div className="space-y-2">
                            <Label htmlFor={`faq-translation-answer-${selectedLanguage}`} className="text-xs">
                              Answer Translation
                              <span className="text-xs text-muted-foreground ml-2">
                                Optional
                              </span>
                            </Label>
                            <Textarea
                              id={`faq-translation-answer-${selectedLanguage}`}
                              placeholder={`Answer in ${availableLanguages.find(lang => lang.code === selectedLanguage)?.name}`}
                              value={faqTranslations[selectedLanguage]?.answer || ''}
                              onChange={(e) => handleTranslationChange(selectedLanguage, 'answer', e.target.value)}
                              rows={3}
                              className="text-sm"
                            />
                          </div>
                        </div>
                      )}

                      {/* Show message when no language selected */}
                      {!selectedLanguage && (
                        <div className="text-center py-4 text-muted-foreground text-sm">
                          Select a language above to add translations
                        </div>
                      )}
                    </div>
                  )}

                  <div className="flex gap-2 pt-4">
                    <Button
                      onClick={handleAddFAQ}
                      disabled={addingFaq || !newQuestion.trim() || !newAnswer.trim()}
                      className="flex-1"
                    >
                      {addingFaq ? (
                        <>
                          <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-current mr-2" />
                          Adding FAQ...
                        </>
                      ) : (
                        <>
                          <Plus className="h-4 w-4 mr-2" />
                          Add FAQ
                        </>
                      )}
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => {
                        resetModalForm();
                        setIsAddModalOpen(false);
                      }}
                    >
                      Cancel
                    </Button>
                  </div>
                </div>
              </DialogContent>
            </Dialog>
          </div>
        </div>

        {/* Existing FAQs List */}
        {faqs.length > 0 && (
          <div className="space-y-4">
            <div className="border-t pt-6">
              <div className="flex items-center justify-between mb-4">
                <h4 className="font-medium text-lg">
                  FAQ List ({faqs.length} questions)
                </h4>
                <Badge variant="secondary">
                  {faqs.reduce((total, faq) => total + (faq.translations ? Object.keys(faq.translations).length : 0), 0)} translations
                </Badge>
              </div>
              
              <div className="space-y-4">
                {faqs.map((faq, index) => (
                  <div key={faq.id} className="p-4 border rounded-lg bg-muted/5">
                    {/* FAQ Header */}
                    <div className="flex items-center justify-between mb-4">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
                          <span className="font-bold text-primary text-sm">
                            {index + 1}
                          </span>
                        </div>
                        <div>
                          <h5 className="font-semibold text-lg">{faq.question}</h5>
                          <div className="flex items-center gap-2 mt-1">
                            <Badge variant="secondary">
                              FAQ {index + 1}
                            </Badge>
                            {enableTranslations && faq.translations && Object.keys(faq.translations).length > 0 && (
                              <Badge variant="outline" className="text-xs flex items-center gap-1">
                                <Globe className="w-3 h-3" />
                                {Object.keys(faq.translations).length} translations
                              </Badge>
                            )}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {enableTranslations && (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => openTranslateModal(faq)}
                            className="flex items-center gap-2"
                          >
                            <Languages className="w-4 h-4" />
                            Translate
                          </Button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleFaqRemove(faq.id)}
                          className="text-destructive hover:bg-destructive/10 p-2 rounded-lg transition-colors"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    {/* Question & Answer Edit */}
                    <div className="space-y-4">
                      <div className="space-y-2">
                        <Label htmlFor={`faq-${faq.id}-question`} className="text-sm">
                          Question *
                        </Label>
                        <Input
                          id={`faq-${faq.id}-question`}
                          value={faq.question}
                          onChange={(e) => updateFaq(faq.id, 'question', e.target.value)}
                          placeholder="Enter the question"
                        />
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor={`faq-${faq.id}-answer`} className="text-sm">
                          Answer *
                        </Label>
                        <Textarea
                          id={`faq-${faq.id}-answer`}
                          value={faq.answer}
                          onChange={(e) => updateFaq(faq.id, 'answer', e.target.value)}
                          placeholder="Enter the answer"
                          rows={4}
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Empty State */}
        {faqs.length === 0 && (
          <div className="text-center py-8 border-2 border-dashed rounded-lg">
            <HelpCircle className="w-12 h-12 text-muted-foreground mx-auto mb-3" />
            <p className="text-muted-foreground">No FAQs added yet</p>
            <p className="text-sm text-muted-foreground mt-1">
              Add frequently asked questions to help your customers
            </p>
          </div>
        )}

        {/* Translate Modal */}
        <Dialog open={isTranslateModalOpen} onOpenChange={setIsTranslateModalOpen}>
          <DialogContent className="sm:max-w-2xl">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Languages className="w-5 h-5" />
                Translate FAQ
              </DialogTitle>
              <DialogDescription>
                Add translations for "{translatingFaq?.question}" in different languages
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 py-4">
              {/* Language Selector */}
              <div className="space-y-2">
                <Label htmlFor="variant-translation-language" className="text-sm">
                  Select Language to Translate
                </Label>
                <Select value={selectedLanguage} onValueChange={setSelectedLanguage}>
                  <SelectTrigger>
                    <SelectValue placeholder="Choose a language..." />
                  </SelectTrigger>
                  <SelectContent>
                    {availableLanguages.map(lang => (
                      <SelectItem key={lang.code} value={lang.code}>
                        {lang.name} ({lang.code.toUpperCase()})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Translation Input Fields (Only show when language is selected) */}
              {selectedLanguage && (
                <div className="space-y-3 p-3 border rounded-lg bg-muted/5">
                  <div className="flex items-center gap-2 mb-2">
                    <Badge variant="secondary" className="text-xs">
                      {selectedLanguage.toUpperCase()}
                    </Badge>
                    <span className="text-sm font-medium">
                      {availableLanguages.find(lang => lang.code === selectedLanguage)?.name}
                    </span>
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor={`variant-translation-question-${selectedLanguage}`} className="text-sm">
                      Question Translation
                      <span className="text-xs text-muted-foreground ml-2">
                        Optional
                      </span>
                    </Label>
                    <Input
                      id={`variant-translation-question-${selectedLanguage}`}
                      placeholder={`Question in ${availableLanguages.find(lang => lang.code === selectedLanguage)?.name}`}
                      value={variantTranslations[selectedLanguage]?.question || ''}
                      onChange={(e) => handleVariantTranslationChange(selectedLanguage, 'question', e.target.value)}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor={`variant-translation-answer-${selectedLanguage}`} className="text-sm">
                      Answer Translation
                      <span className="text-xs text-muted-foreground ml-2">
                        Optional
                      </span>
                    </Label>
                    <Textarea
                      id={`variant-translation-answer-${selectedLanguage}`}
                      placeholder={`Answer in ${availableLanguages.find(lang => lang.code === selectedLanguage)?.name}`}
                      value={variantTranslations[selectedLanguage]?.answer || ''}
                      onChange={(e) => handleVariantTranslationChange(selectedLanguage, 'answer', e.target.value)}
                      rows={3}
                    />
                  </div>
                </div>
              )}

              {/* Show message when no language selected */}
              {!selectedLanguage && (
                <div className="text-center py-4 text-muted-foreground text-sm">
                  Select a language above to add translations
                </div>
              )}

              <div className="flex gap-2 pt-4">
                <Button
                  onClick={saveVariantTranslations}
                  className="flex-1"
                >
                  <Languages className="h-4 w-4 mr-2" />
                  Save Translations
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setIsTranslateModalOpen(false);
                    setTranslatingFaq(null);
                    setVariantTranslations({});
                    setSelectedLanguage("");
                  }}
                >
                  Cancel
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </CardContent>
    </Card>
  );
}