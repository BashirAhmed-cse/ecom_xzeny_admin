// app/admin/products/add/TiptapEditor.tsx
"use client";

import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Underline from '@tiptap/extension-underline';
import TextAlign from '@tiptap/extension-text-align';
import Link from '@tiptap/extension-link';
import Image from '@tiptap/extension-image';
import Color from '@tiptap/extension-color';
import { TextStyle } from '@tiptap/extension-text-style';
import { 
  Bold, 
  Italic, 
  Underline as UnderlineIcon,
  List, 
  ListOrdered, 
  Undo, 
  Redo,
  Heading1,
  Heading2,
  Heading3,
  Quote,
  Code,
  Link as LinkIcon,
  Image as ImageIcon,
  AlignLeft,
  AlignCenter,
  AlignRight,
  AlignJustify,
  Palette,
  Minus,
  Upload,
  X,
  Maximize,
  Minimize
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useEffect, useState, useRef } from 'react';
import { cn } from '@/lib/utils';

interface TiptapEditorProps {
  value?: string; // Make optional
  content?: string; // Add content prop
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
}

// Custom Image extension with resize functionality
const ResizableImage = Image.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      width: {
        default: '100%',
        parseHTML: element => element.getAttribute('width') || '100%',
        renderHTML: attributes => {
          return {
            width: attributes.width
          };
        },
      },
      height: {
        default: 'auto',
        parseHTML: element => element.getAttribute('height') || 'auto',
        renderHTML: attributes => {
          return {
            height: attributes.height
          };
        },
      },
      style: {
        default: null,
        parseHTML: element => element.getAttribute('style'),
        renderHTML: attributes => {
          return {
            style: `max-width: 100%; width: ${attributes.width}; height: ${attributes.height}; cursor: pointer; border: 2px dashed transparent; transition: border-color 0.2s;`
          };
        },
      },
    };
  },
});

const API_URL = process.env.NEXT_PUBLIC_API_URL;

const TiptapEditor = ({ value, content, onChange, placeholder, className }: TiptapEditorProps) => {
    const editorContent = value !== undefined ? value : content !== undefined ? content : '';
  const [mounted, setMounted] = useState(false);
  const [showLinkInput, setShowLinkInput] = useState(false);
  const [linkUrl, setLinkUrl] = useState('');
  const [showColorPicker, setShowColorPicker] = useState(false);
  const [showImageUpload, setShowImageUpload] = useState(false);
  const [imageUrl, setImageUrl] = useState('');
  const [uploading, setUploading] = useState(false);
  const [selectedImage, setSelectedImage] = useState<HTMLElement | null>(null);
  const [isResizing, setIsResizing] = useState(false);
  const [resizeDirection, setResizeDirection] = useState<'se' | 'sw' | 'ne' | 'nw' | null>(null);
  
  const editorRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: {
          levels: [1, 2, 3],
        },
        bulletList: {
          HTMLAttributes: {
            class: 'list-disc list-outside ml-4',
          },
        },
        orderedList: {
          HTMLAttributes: {
            class: 'list-decimal list-outside ml-4',
          },
        },
        codeBlock: {
          HTMLAttributes: {
            class: 'bg-gray-100 p-4 rounded-lg font-mono text-sm',
          },
        },
        blockquote: {
          HTMLAttributes: {
            class: 'border-l-4 border-gray-300 pl-4 italic my-4',
          },
        },
      }),
      Underline,
      TextStyle,
      Color.configure({
        types: ['textStyle'],
      }),
      TextAlign.configure({
        types: ['heading', 'paragraph'],
        alignments: ['left', 'center', 'right', 'justify'],
      }),
      Link.configure({
        openOnClick: false,
        HTMLAttributes: {
          class: 'text-blue-500 underline hover:text-blue-700 transition-colors',
          rel: 'noopener noreferrer',
          target: '_blank',
        },
        validate: href => /^https?:\/\//.test(href),
      }),
      ResizableImage.configure({
        HTMLAttributes: {
          class: 'rounded-lg max-w-full my-4 select-none',
          loading: 'lazy',
        },
        inline: false,
      }),
    ],
    content: mounted ? editorContent : '',
    onUpdate: ({ editor }) => {
      const html = editor.getHTML();
      onChange(html);
    },
    editorProps: {
      attributes: {
        class: 'prose prose-sm sm:prose-base max-w-none focus:outline-none min-h-[200px] p-4',
        placeholder: placeholder || 'Start writing your product description...',
      },
    },
    immediatelyRender: false,
  });

  // Sync external value changes
useEffect(() => {
    if (editor && mounted && editorContent !== editor.getHTML()) {
      console.log('Setting editor content:', {
        editorContent,
        editorHTML: editor.getHTML(),
        contentLength: editorContent.length
      });
      editor.commands.setContent(editorContent, false);
    }
  }, [editor, editorContent, mounted]);

  // Handle image selection and resize
  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      
      if (target.tagName === 'IMG') {
        setSelectedImage(target);
        // Add resize handles
        addResizeHandles(target);
      } else if (!target.closest('.resize-handle')) {
        setSelectedImage(null);
        removeResizeHandles();
      }
    };

    const handleMouseDown = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (target.classList.contains('resize-handle')) {
        e.preventDefault();
        setIsResizing(true);
        setResizeDirection(target.dataset.direction as any);
        document.addEventListener('mousemove', handleMouseMove);
        document.addEventListener('mouseup', handleMouseUp);
      }
    };

    const handleMouseMove = (e: MouseEvent) => {
      if (!isResizing || !selectedImage || !resizeDirection) return;

      const rect = selectedImage.getBoundingClientRect();
      const containerRect = editorRef.current?.getBoundingClientRect();
      if (!containerRect) return;

      let newWidth = rect.width;
      let newHeight = rect.height;

      switch (resizeDirection) {
        case 'se': // bottom-right
          newWidth = e.clientX - rect.left;
          newHeight = e.clientY - rect.top;
          break;
        case 'sw': // bottom-left
          newWidth = rect.right - e.clientX;
          newHeight = e.clientY - rect.top;
          break;
        case 'ne': // top-right
          newWidth = e.clientX - rect.left;
          newHeight = rect.bottom - e.clientY;
          break;
        case 'nw': // top-left
          newWidth = rect.right - e.clientX;
          newHeight = rect.bottom - e.clientY;
          break;
      }

      // Minimum size
      newWidth = Math.max(50, newWidth);
      newHeight = Math.max(50, newHeight);

      // Update image attributes
      if (editor && selectedImage) {
        const imgSrc = selectedImage.getAttribute('src');
        if (imgSrc) {
          editor.chain().focus().setImageAttributes({
            src: imgSrc,
            width: `${newWidth}px`,
            height: `${newHeight}px`
          }).run();
        }
      }
    };

    const handleMouseUp = () => {
      setIsResizing(false);
      setResizeDirection(null);
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };

    const editorElement = editorRef.current;
    if (editorElement) {
      editorElement.addEventListener('click', handleClick);
      editorElement.addEventListener('mousedown', handleMouseDown);
    }

    return () => {
      if (editorElement) {
        editorElement.removeEventListener('click', handleClick);
        editorElement.removeEventListener('mousedown', handleMouseDown);
      }
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };
  }, [editor, isResizing, resizeDirection, selectedImage]);

  // Add resize handles to selected image
  const addResizeHandles = (img: HTMLElement) => {
    removeResizeHandles();
    
    const handles = ['nw', 'ne', 'sw', 'se'];
    handles.forEach(direction => {
      const handle = document.createElement('div');
      handle.className = `resize-handle resize-handle-${direction}`;
      handle.dataset.direction = direction;
      handle.style.cssText = `
        position: absolute;
        width: 10px;
        height: 10px;
        background: #3b82f6;
        border: 2px solid white;
        border-radius: 2px;
        z-index: 1000;
        cursor: ${direction}-resize;
      `;
      
      const rect = img.getBoundingClientRect();
      const containerRect = editorRef.current?.getBoundingClientRect();
      if (!containerRect) return;

      const relativeLeft = rect.left - containerRect.left;
      const relativeTop = rect.top - containerRect.top;

      switch (direction) {
        case 'nw':
          handle.style.left = `${relativeLeft - 5}px`;
          handle.style.top = `${relativeTop - 5}px`;
          break;
        case 'ne':
          handle.style.left = `${relativeLeft + rect.width - 5}px`;
          handle.style.top = `${relativeTop - 5}px`;
          break;
        case 'sw':
          handle.style.left = `${relativeLeft - 5}px`;
          handle.style.top = `${relativeTop + rect.height - 5}px`;
          break;
        case 'se':
          handle.style.left = `${relativeLeft + rect.width - 5}px`;
          handle.style.top = `${relativeTop + rect.height - 5}px`;
          break;
      }

      editorRef.current?.appendChild(handle);
    });

    // Add selected style to image
    img.style.border = '2px dashed #3b82f6';
  };

  // Remove resize handles
  const removeResizeHandles = () => {
    const handles = editorRef.current?.querySelectorAll('.resize-handle');
    handles?.forEach(handle => handle.remove());
    
    // Remove selected style from all images
    const images = editorRef.current?.querySelectorAll('img');
    images?.forEach(img => {
      img.style.border = '2px dashed transparent';
    });
  };

  // Handle file upload
  const handleFileUpload = async (file: File) => {
    if (!file) return;

    // Validate file type
    const validTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif'];
    if (!validTypes.includes(file.type)) {
      alert('Please select a valid image file (JPEG, PNG, WebP, GIF)');
      return;
    }

    // Validate file size (5MB max)
    const maxSize = 5 * 1024 * 1024;
    if (file.size > maxSize) {
      alert('Image size should be less than 5MB');
      return;
    }

    setUploading(true);

    try {
      // Create FormData for file upload
      const formData = new FormData();
      formData.append('image', file);

      const response = await fetch(`${API_URL}/api/file/tiptap-upload`, {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Upload failed');
      }

      const data = await response.json();
      
      // Insert the uploaded image into the editor
      if (data.url && editor) {
        editor.chain().focus().setImage({ 
          src: data.url,
          width: '100%',
          height: 'auto'
        }).run();
        setShowImageUpload(false);
        setImageUrl('');
      }
    } catch (error) {
      console.error('Upload error:', error);
      alert('Failed to upload image. Please try again.');
      
      // Fallback: Create object URL for local preview (temporary)
      const objectUrl = URL.createObjectURL(file);
      if (editor) {
        editor.chain().focus().setImage({ 
          src: objectUrl,
          width: '100%',
          height: 'auto'
        }).run();
        setShowImageUpload(false);
        setImageUrl('');
        
        setTimeout(() => {
          URL.revokeObjectURL(objectUrl);
        }, 60000);
      }
    } finally {
      setUploading(false);
    }
  };

  // Handle file input change
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handleFileUpload(file);
    }
  };

  // Handle drag and drop
  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (file) {
      handleFileUpload(file);
    }
  };

  // Handle paste event for images
  const handlePaste = (e: React.ClipboardEvent<HTMLDivElement>) => {
    const items = e.clipboardData?.items;
    if (items) {
      for (let i = 0; i < items.length; i++) {
        if (items[i].type.indexOf('image') !== -1) {
          const file = items[i].getAsFile();
          if (file) {
            e.preventDefault();
            handleFileUpload(file);
            return;
          }
        }
      }
    }
  };

  // Add image via URL
  const addImageByUrl = () => {
    if (imageUrl) {
      // Enhanced URL validation
      if (!/^https?:\/\/.+\.(jpg|jpeg|png|webp|gif|svg|bmp)(\?.*)?$/i.test(imageUrl)) {
        alert('Please enter a valid image URL (jpg, png, webp, gif, svg, bmp)');
        return;
      }
      
      if (editor) {
        editor.chain().focus().setImage({ 
          src: imageUrl,
          width: '100%',
          height: 'auto'
        }).run();
        setShowImageUpload(false);
        setImageUrl('');
      }
    }
  };

  // Reset image to original size
  const resetImageSize = () => {
    if (!selectedImage || !editor) return;
    
    const imgSrc = selectedImage.getAttribute('src');
    if (imgSrc) {
      editor.chain().focus().setImageAttributes({
        src: imgSrc,
        width: '100%',
        height: 'auto'
      }).run();
    }
  };

  // Make image full width
  const makeImageFullWidth = () => {
    if (!selectedImage || !editor) return;
    
    const imgSrc = selectedImage.getAttribute('src');
    if (imgSrc) {
      editor.chain().focus().setImageAttributes({
        src: imgSrc,
        width: '100%',
        height: 'auto'
      }).run();
    }
  };

  // Enhanced link handler
  const handleLink = () => {
    if (!editor) return;

    if (editor.isActive('link')) {
      editor.chain().focus().unsetLink().run();
      setShowLinkInput(false);
    } else {
      setShowLinkInput(true);
      const previousUrl = editor.getAttributes('link').href || '';
      setLinkUrl(previousUrl);
    }
  };

  const confirmLink = () => {
    if (editor && linkUrl) {
      // Add https if missing
      let finalUrl = linkUrl;
      if (!/^https?:\/\//.test(linkUrl)) {
        finalUrl = `https://${linkUrl}`;
      }
      
      editor.chain().focus().setLink({ href: finalUrl }).run();
    }
    setShowLinkInput(false);
    setLinkUrl('');
  };

  const cancelLink = () => {
    setShowLinkInput(false);
    setLinkUrl('');
  };

  // Color picker handler
  const setColor = (color: string) => {
    if (editor) {
      editor.chain().focus().setColor(color).run();
    }
    setShowColorPicker(false);
  };

  // Clear formatting
  const clearFormatting = () => {
    if (editor) {
      editor.chain().focus().clearNodes().unsetAllMarks().run();
    }
  };

  // Add horizontal rule
  const addHorizontalRule = () => {
    if (editor) {
      editor.chain().focus().setHorizontalRule().run();
    }
  };

  // Don't render editor until mounted (client-side)
  if (!mounted) {
    return (
      <div className={cn("border rounded-lg min-h-[200px] p-4 bg-muted/50 flex items-center justify-center", className)}>
        <div className="text-center text-muted-foreground">
          <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary mx-auto mb-2"></div>
          Loading editor...
        </div>
      </div>
    );
  }

  if (!editor) {
    return (
      <div className={cn("border rounded-lg min-h-[200px] p-4 bg-muted/50 flex items-center justify-center", className)}>
        <div className="text-center text-muted-foreground">
          Failed to initialize editor
        </div>
      </div>
    );
  }

  return (
    <div className={cn("border rounded-lg bg-background relative", className)} ref={editorRef}>
      {/* Enhanced Toolbar */}
      <div className="border-b p-2 flex items-center gap-1 flex-wrap bg-muted/30">
        {/* History */}
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => editor.chain().focus().undo().run()}
          disabled={!editor.can().chain().undo().run()}
          title="Undo"
        >
          <Undo className="h-4 w-4" />
        </Button>
        
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => editor.chain().focus().redo().run()}
          disabled={!editor.can().chain().redo().run()}
          title="Redo"
        >
          <Redo className="h-4 w-4" />
        </Button>

        <div className="w-px h-6 bg-border mx-1" />

        {/* Headings */}
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}
          className={cn(
            editor.isActive('heading', { level: 1 }) && 'bg-primary text-primary-foreground'
          )}
          title="Heading 1"
        >
          H1
        </Button>

        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
          className={cn(
            editor.isActive('heading', { level: 2 }) && 'bg-primary text-primary-foreground'
          )}
          title="Heading 2"
        >
          H2
        </Button>

        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}
          className={cn(
            editor.isActive('heading', { level: 3 }) && 'bg-primary text-primary-foreground'
          )}
          title="Heading 3"
        >
          H3
        </Button>

        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => editor.chain().focus().setParagraph().run()}
          className={cn(
            editor.isActive('paragraph') && 'bg-primary text-primary-foreground'
          )}
          title="Paragraph"
        >
          P
        </Button>

        <div className="w-px h-6 bg-border mx-1" />

        {/* Text Formatting */}
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => editor.chain().focus().toggleBold().run()}
          className={cn(
            editor.isActive('bold') && 'bg-primary text-primary-foreground'
          )}
          title="Bold"
        >
          <Bold className="h-4 w-4" />
        </Button>
        
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => editor.chain().focus().toggleItalic().run()}
          className={cn(
            editor.isActive('italic') && 'bg-primary text-primary-foreground'
          )}
          title="Italic"
        >
          <Italic className="h-4 w-4" />
        </Button>

        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => editor.chain().focus().toggleUnderline().run()}
          className={cn(
            editor.isActive('underline') && 'bg-primary text-primary-foreground'
          )}
          title="Underline"
        >
          <UnderlineIcon className="h-4 w-4" />
        </Button>

        {/* Color Picker */}
        <div className="relative">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setShowColorPicker(!showColorPicker)}
            title="Text Color"
          >
            <Palette className="h-4 w-4" />
          </Button>
          {showColorPicker && (
            <div className="absolute top-full left-0 mt-1 p-2 bg-background border rounded-lg shadow-lg z-50">
              <div className="grid grid-cols-5 gap-1">
                {[
                  '#000000', '#FFFFFF', '#EF4444', '#10B981', '#3B82F6', 
                  '#8B5CF6', '#6B7280', '#F59E0B', '#EC4899', '#06B6D4'
                ].map((color) => (
                  <button
                    key={color}
                    type="button"
                    className="w-6 h-6 rounded border border-gray-300 hover:scale-110 transition-transform"
                    style={{ backgroundColor: color }}
                    onClick={() => setColor(color)}
                    title={color}
                  />
                ))}
              </div>
              <div className="mt-2 flex gap-1">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setColor('#000000');
                    setShowColorPicker(false);
                  }}
                >
                  Reset
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setShowColorPicker(false)}
                >
                  Close
                </Button>
              </div>
            </div>
          )}
        </div>

        <div className="w-px h-6 bg-border mx-1" />

        {/* Lists */}
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => editor.chain().focus().toggleBulletList().run()}
          className={cn(
            editor.isActive('bulletList') && 'bg-primary text-primary-foreground'
          )}
          title="Bullet List"
        >
          <List className="h-4 w-4" />
        </Button>
        
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => editor.chain().focus().toggleOrderedList().run()}
          className={cn(
            editor.isActive('orderedList') && 'bg-primary text-primary-foreground'
          )}
          title="Numbered List"
        >
          <ListOrdered className="h-4 w-4" />
        </Button>

        <div className="w-px h-6 bg-border mx-1" />

        {/* Text Alignment */}
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => editor.chain().focus().setTextAlign('left').run()}
          className={cn(
            editor.isActive({ textAlign: 'left' }) && 'bg-primary text-primary-foreground'
          )}
          title="Align Left"
        >
          <AlignLeft className="h-4 w-4" />
        </Button>

        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => editor.chain().focus().setTextAlign('center').run()}
          className={cn(
            editor.isActive({ textAlign: 'center' }) && 'bg-primary text-primary-foreground'
          )}
          title="Align Center"
        >
          <AlignCenter className="h-4 w-4" />
        </Button>

        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => editor.chain().focus().setTextAlign('right').run()}
          className={cn(
            editor.isActive({ textAlign: 'right' }) && 'bg-primary text-primary-foreground'
          )}
          title="Align Right"
        >
          <AlignRight className="h-4 w-4" />
        </Button>

        <div className="w-px h-6 bg-border mx-1" />

        {/* Block Elements */}
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => editor.chain().focus().toggleBlockquote().run()}
          className={cn(
            editor.isActive('blockquote') && 'bg-primary text-primary-foreground'
          )}
          title="Blockquote"
        >
          <Quote className="h-4 w-4" />
        </Button>

        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => editor.chain().focus().toggleCodeBlock().run()}
          className={cn(
            editor.isActive('codeBlock') && 'bg-primary text-primary-foreground'
          )}
          title="Code Block"
        >
          <Code className="h-4 w-4" />
        </Button>

        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={addHorizontalRule}
          title="Horizontal Rule"
        >
          <Minus className="h-4 w-4" />
        </Button>

        <div className="w-px h-6 bg-border mx-1" />

        {/* Media & Links */}
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={handleLink}
          className={cn(
            editor.isActive('link') && 'bg-primary text-primary-foreground'
          )}
          title="Add Link"
        >
          <LinkIcon className="h-4 w-4" />
        </Button>

        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => setShowImageUpload(true)}
          className={cn(
            showImageUpload && 'bg-primary text-primary-foreground'
          )}
          title="Add Image"
        >
          <ImageIcon className="h-4 w-4" />
        </Button>

        <div className="w-px h-6 bg-border mx-1" />

        {/* Image Controls */}
        {selectedImage && (
          <>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={makeImageFullWidth}
              title="Full Width"
            >
              <Maximize className="h-4 w-4" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={resetImageSize}
              title="Reset Size"
            >
              <Minimize className="h-4 w-4" />
            </Button>
          </>
        )}

        <div className="w-px h-6 bg-border mx-1" />

        {/* Clear Formatting */}
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={clearFormatting}
          title="Clear Formatting"
        >
          Clear
        </Button>
      </div>

      {/* Link Input */}
      {showLinkInput && (
        <div className="border-b p-2 bg-muted/20 flex gap-2">
          <input
            type="url"
            value={linkUrl}
            onChange={(e) => setLinkUrl(e.target.value)}
            placeholder="https://example.com"
            className="flex-1 px-2 py-1 text-sm border rounded"
            onKeyPress={(e) => e.key === 'Enter' && confirmLink()}
            autoFocus
          />
          <Button size="sm" onClick={confirmLink}>
            Apply
          </Button>
          <Button variant="outline" size="sm" onClick={cancelLink}>
            Cancel
          </Button>
        </div>
      )}

      {/* Image Upload Interface */}
      {showImageUpload && (
        <div className="border-b p-4 bg-muted/20">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-medium">Add Image</h3>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setShowImageUpload(false);
                setImageUrl('');
              }}
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
          
          <div className="space-y-4">
            {/* Upload via File */}
            <div 
              className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center hover:border-gray-400 transition-colors cursor-pointer"
              onDrop={handleDrop}
              onDragOver={(e) => e.preventDefault()}
              onClick={() => document.getElementById('file-upload')?.click()}
            >
              <Upload className="h-8 w-8 text-gray-400 mx-auto mb-2" />
              <p className="text-sm text-gray-600 mb-1">
                Drag and drop an image here, or click to select
              </p>
              <p className="text-xs text-gray-500">
                Supports JPG, PNG, WebP, GIF (Max 5MB)
              </p>
              <input
                id="file-upload"
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleFileChange}
              />
            </div>

            {/* Or separator */}
            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-gray-300" />
              </div>
              <div className="relative flex justify-center text-xs">
                <span className="bg-background px-2 text-gray-500">OR</span>
              </div>
            </div>

            {/* Upload via URL */}
            <div className="space-y-2">
              <label className="text-sm font-medium">Add via URL</label>
              <div className="flex gap-2">
                <input
                  type="url"
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  placeholder="https://example.com/image.jpg"
                  className="flex-1 px-3 py-2 text-sm border rounded"
                  onKeyPress={(e) => e.key === 'Enter' && addImageByUrl()}
                />
                <Button 
                  size="sm" 
                  onClick={addImageByUrl}
                  disabled={!imageUrl}
                >
                  Add URL
                </Button>
              </div>
            </div>
          </div>

          {/* Uploading State */}
          {uploading && (
            <div className="mt-3 p-3 bg-blue-50 rounded-lg">
              <div className="flex items-center gap-2">
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600" />
                <span className="text-sm text-blue-700">Uploading image...</span>
              </div>
            </div>
          )}
        </div>
      )}
      
      {/* Editor Content */}
      <div onPaste={handlePaste}>
        <EditorContent 
          editor={editor} 
          className="min-h-[200px] max-h-[500px] overflow-y-auto"
        />
      </div>

      {/* Character Count */}
      <div className="border-t px-4 py-2 text-xs text-muted-foreground bg-muted/20">
        {editor.getText().length} characters • {editor.getText().split(/\s+/).filter(word => word.length > 0).length} words
      </div>

      {/* Resize Instructions */}
      {selectedImage && (
        <div className="absolute bottom-2 right-2 bg-blue-600 text-white text-xs px-2 py-1 rounded">
          Drag corners to resize
        </div>
      )}
    </div>
  );
};

export default TiptapEditor;