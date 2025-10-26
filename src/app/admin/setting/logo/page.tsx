'use client';

import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import Swal from 'sweetalert2';

type WebsiteLogo = {
  id?: string;
  logo_url: string;
  website_title: string;
  logo_alt: string;
  is_active?: boolean;
};

export default function WebsiteLogoForm() {
  const [logoData, setLogoData] = useState<WebsiteLogo>({
    logo_url: '',
    website_title: '',
    logo_alt: '',
    is_active: true
  });
  const [logos, setLogos] = useState<WebsiteLogo[]>([]);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [fetchError, setFetchError] = useState<string>('');
  const [isEditing, setIsEditing] = useState(false);
  
  const API_URL = process.env.NEXT_PUBLIC_API_URL;

  // Fetch existing logos data
  useEffect(() => {
    fetchLogos();
  }, []);

  const fetchLogos = async () => {
    try {
      setLoading(true);
      setFetchError('');
      const res = await fetch(`${API_URL}/api/settings/website-logo`);
      
      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.message || `Failed to fetch logos: ${res.status}`);
      }
      
      const data = await res.json();
      if (data && data.success) {
        const logosArray = Array.isArray(data.data) ? data.data : [data.data].filter(Boolean);
        setLogos(logosArray);
        
        // Set the first active logo as current data, or first logo if no active
        const activeLogo = logosArray.find(logo => logo.is_active) || logosArray[0];
        if (activeLogo) {
          setLogoData(activeLogo);
          setIsEditing(true);
        }
      }
    } catch (error) {
      console.error('Error fetching logos:', error);
      setFetchError(error instanceof Error ? error.message : 'Failed to load logo data');
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setLogoData(prev => ({ ...prev, [name]: value }));
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file type
    const validTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif'];
    if (!validTypes.includes(file.type)) {
      Swal.fire('Error', 'Please select a valid image file (JPEG, PNG, WebP, GIF)', 'error');
      e.target.value = '';
      return;
    }

    // Validate file size (5MB max)
    if (file.size > 5 * 1024 * 1024) {
      Swal.fire('Error', 'Image size should be less than 5MB', 'error');
      e.target.value = '';
      return;
    }

    setUploading(true);

    try {
      const formData = new FormData();
      formData.append('image', file);

      const res = await fetch(`${API_URL}/api/file/upload`, { 
        method: 'POST', 
        body: formData 
      });
      
      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.message || `Upload failed: ${res.status}`);
      }

      const data = await res.json();
      if (data.url) {
        setLogoData(prev => ({ ...prev, logo_url: data.url }));
        Swal.fire('Success', 'Logo uploaded successfully!', 'success');
      }
    } catch (err) {
      console.error('Upload error:', err);
      Swal.fire(
        'Error', 
        err instanceof Error ? err.message : 'Failed to upload image. Please try again.', 
        'error'
      );
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Basic validation
    if (!logoData.logo_url) {
      Swal.fire('Error', 'Please upload a logo image', 'error');
      return;
    }

    if (!logoData.website_title.trim()) {
      Swal.fire('Error', 'Website title is required', 'error');
      return;
    }

    setLoading(true);
    try {
      const url = isEditing && logoData.id 
        ? `${API_URL}/api/settings/website-logo/${logoData.id}`
        : `${API_URL}/api/settings/website-logo`;
      
      const method = isEditing && logoData.id ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method: method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(logoData)
      });
      
      const data = await res.json();
      
      if (res.ok && data.success) {
        Swal.fire('Success', `Logo ${isEditing ? 'updated' : 'created'} successfully!`, 'success');
        await fetchLogos(); // Refresh the list
        if (!isEditing) {
          resetForm();
        }
      } else {
        throw new Error(data.message || `Failed to save: ${res.status}`);
      }
    } catch (err) {
      console.error('Save error:', err);
      Swal.fire(
        'Error', 
        err instanceof Error ? err.message : 'Something went wrong', 
        'error'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (logo: WebsiteLogo) => {
    setLogoData(logo);
    setIsEditing(true);
    // Scroll to form
    document.getElementById('logo-form')?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleDelete = async (logoId: string) => {
    const result = await Swal.fire({
      title: 'Are you sure?',
      text: "You won't be able to revert this!",
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#d33',
      cancelButtonColor: '#3085d6',
      confirmButtonText: 'Yes, delete it!'
    });

    if (result.isConfirmed) {
      try {
        setLoading(true);
        const res = await fetch(`${API_URL}/api/settings/website-logo/${logoId}`, {
          method: 'DELETE',
        });
        
        const data = await res.json();
        
        if (res.ok && data.success) {
          Swal.fire('Deleted!', 'Logo has been deleted.', 'success');
          await fetchLogos();
          // If we deleted the currently edited logo, reset form
          if (logoData.id === logoId) {
            resetForm();
          }
        } else {
          throw new Error(data.message || `Delete failed: ${res.status}`);
        }
      } catch (err) {
        console.error('Delete error:', err);
        Swal.fire(
          'Error', 
          err instanceof Error ? err.message : 'Failed to delete logo', 
          'error'
        );
      } finally {
        setLoading(false);
      }
    }
  };

  // Add the missing handleSetActive function
  const handleSetActive = async (logoId: string) => {
    try {
      setLoading(true);
      const res = await fetch(`${API_URL}/api/settings/website-logo/${logoId}/set-active`, {
        method: 'PUT',
      });
      
      const data = await res.json();
      
      if (res.ok && data.success) {
        Swal.fire('Success', 'Active logo updated successfully!', 'success');
        await fetchLogos();
      } else {
        throw new Error(data.message || `Failed to set active: ${res.status}`);
      }
    } catch (err) {
      console.error('Set active error:', err);
      Swal.fire(
        'Error', 
        err instanceof Error ? err.message : 'Failed to set active logo', 
        'error'
      );
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setLogoData({
      logo_url: '',
      website_title: '',
      logo_alt: '',
      is_active: true
    });
    setIsEditing(false);
  };

  if (loading && logos.length === 0) {
    return (
      <div className="max-w-6xl mx-auto p-6">
        <div className="animate-pulse">Loading logo settings...</div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto p-6 space-y-6">
      {fetchError && (
        <div className="p-3 bg-red-50 border border-red-200 rounded-md text-red-700 dark:bg-red-900/20 dark:border-red-800 dark:text-red-400">
          {fetchError}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Logo Form */}
        <Card id="logo-form">
          <CardHeader>
            <CardTitle>
              {isEditing ? 'Edit Logo' : 'Create New Logo'}
            </CardTitle>
            <CardDescription>
              {isEditing ? 'Update your logo settings' : 'Add a new logo to your website'}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="logo_upload">Upload Logo *</Label>
                <input
                  type="file"
                  id="logo_upload"
                  onChange={handleFileUpload}
                  accept="image/*"
                  className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100 dark:file:bg-blue-900 dark:file:text-blue-300"
                  disabled={uploading}
                />
                {uploading && <p className="text-sm text-blue-500">Uploading...</p>}
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  Supported formats: JPEG, PNG, WebP, GIF. Max size: 5MB
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="website_title">Website Title *</Label>
                <Input
                  type="text"
                  id="website_title"
                  name="website_title"
                  value={logoData.website_title}
                  onChange={handleChange}
                  placeholder="My Ecommerce Site"
                  required
                  disabled={loading}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="logo_alt">Logo Alt Text</Label>
                <Input
                  type="text"
                  id="logo_alt"
                  name="logo_alt"
                  value={logoData.logo_alt}
                  onChange={handleChange}
                  placeholder="My Ecommerce Site Logo"
                  disabled={loading}
                />
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  Important for SEO and accessibility
                </p>
              </div>

              {logoData.logo_url && (
                <div className="space-y-2">
                  <Label>Preview:</Label>
                  <div className="p-4 bg-gray-50 dark:bg-gray-800 rounded-lg flex justify-center">
                    <img 
                      src={logoData.logo_url} 
                      alt={logoData.logo_alt || 'Website logo preview'} 
                      className="max-h-20 max-w-full object-contain"
                    />
                  </div>
                </div>
              )}

              <div className="flex space-x-3 pt-4">
                <Button 
                  type="submit" 
                  disabled={loading || uploading || !logoData.logo_url}
                  className="flex-1"
                >
                  {loading ? 'Saving...' : (isEditing ? 'Update Logo' : 'Create Logo')}
                </Button>
                
                {isEditing && (
                  <Button 
                    type="button"
                    variant="outline"
                    onClick={resetForm}
                    disabled={loading}
                  >
                    Cancel
                  </Button>
                )}
              </div>
            </form>
          </CardContent>
        </Card>

        {/* Logos List */}
        <Card>
          <CardHeader>
            <CardTitle>Your Logos</CardTitle>
            <CardDescription>
              Manage your existing logos and set active logo
            </CardDescription>
          </CardHeader>
          <CardContent>
            {logos.length === 0 ? (
              <div className="text-center py-8 text-gray-500 dark:text-gray-400">
                No logos found. Create your first logo!
              </div>
            ) : (
              <div className="space-y-4 max-h-96 overflow-y-auto">
                {logos.map((logo) => (
                  <div 
                    key={logo.logo_id} 
                    className={`p-4 border rounded-lg ${
                      logo.is_active 
                        ? 'border-green-200 bg-green-50 dark:border-green-800 dark:bg-green-900/20' 
                        : 'border-gray-200 dark:border-gray-700'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-3">
                        <img 
                          src={logo.logo_url} 
                          alt={logo.logo_alt} 
                          className="h-12 w-12 object-contain"
                        />
                        <div>
                          <h3 className="font-semibold">{logo.website_title}</h3>
                          <p className="text-sm text-gray-500 dark:text-gray-400">
                            {logo.logo_alt}
                          </p>
                          {logo.is_active && (
                            <span className="inline-block px-2 py-1 text-xs bg-green-100 text-green-800 dark:bg-green-800 dark:text-green-100 rounded-full mt-1">
                              Active
                            </span>
                          )}
                        </div>
                      </div>
                      
                      <div className="flex items-center space-x-2">
                        {!logo.is_active && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleSetActive(logo.logo_id)}
                            disabled={loading}
                          >
                            Set Active
                          </Button>
                        )}
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleEdit(logo)}
                          disabled={loading}
                        >
                          Edit
                        </Button>
                        <Button
                          size="sm"
                          variant="destructive"
                          onClick={() => handleDelete(logo.logo_id)}
                          disabled={loading || logo.is_active}
                        >
                          Delete
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}