// app/admin/users/page.tsx
"use client";

import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Plus,
  Users,
  Trash2,
  Edit,
  Mail,
  User,
  Shield,
  Search,
  Filter,
} from "lucide-react";
import { toast, Toaster } from "react-hot-toast";
import Swal from "sweetalert2";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";

interface User {
  user_id: number;
  email: string;
  first_name: string;
  last_name: string;
  role: string;
  is_active: boolean;
  created_at: string;
}

const userFormSchema = z.object({
  email: z.string().email({ message: "Invalid email address" }),
  first_name: z.string().min(1, { message: "First name is required" }),
  last_name: z.string().min(1, { message: "Last name is required" }),
  password: z.string().min(6, { message: "Password must be at least 6 characters" }),
  role: z.enum(["user", "admin"]),
});

type UserFormValues = z.infer<typeof userFormSchema>;

const UsersPage = () => {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState<{ [key: string]: boolean }>({});
  const [editingId, setEditingId] = useState<number | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");

  const API_URL = process.env.NEXT_PUBLIC_API_URL;

  const form = useForm<UserFormValues>({
    resolver: zodResolver(userFormSchema),
    defaultValues: {
      email: "",
      first_name: "",
      last_name: "",
      password: "",
      role: "user",
    },
  });

  // API request helper function
  const apiRequest = async (url: string, method: string, body?: any, successMessage?: string) => {
    try {
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        credentials: 'include',
        body: body ? JSON.stringify(body) : undefined,
      });
      
      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.error || `Failed to ${method.toLowerCase()} user`);
      }
      
      if (successMessage) toast.success(successMessage);
      return res;
    } catch (err: any) {
      console.error(err);
      toast.error(err.message || "An error occurred.");
      throw err;
    }
  };

  // Fetch users function
  const fetchUsers = async () => {
    if (!API_URL) {
      toast.error("API URL not configured");
      return;
    }
    
    setLoading(true);
    try {
      const res = await apiRequest(`${API_URL}/api/users`, "GET");
      const data = await res.json();
      setUsers(Array.isArray(data) ? data : data.users || []);
    } catch (error) {
      // Error is already handled in apiRequest
    } finally {
      setLoading(false);
    }
  };

  // Add user function
  const handleAddUser = async (data: UserFormValues) => {
    setActionLoading(prev => ({ ...prev, add: true }));
    try {
      await apiRequest(
        `${API_URL}/api/users`, 
        "POST", 
        data, 
        "User added successfully!"
      );
      form.reset();
      fetchUsers();
    } finally {
      setActionLoading(prev => ({ ...prev, add: false }));
    }
  };

  // Delete user function
  const handleDeleteUser = async (id: number, email: string) => {
    const result = await Swal.fire({
      title: "Are you sure?",
      text: `User ${email} will be permanently deleted!`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#d33",
      cancelButtonColor: "#3085d6",
      confirmButtonText: "Yes, delete it!",
      cancelButtonText: "Cancel",
    });
    
    if (!result.isConfirmed) return;

    setActionLoading(prev => ({ ...prev, [id]: true }));
    try {
      await apiRequest(
        `${API_URL}/api/users/${id}`, 
        "DELETE", 
        undefined, 
        "User deleted successfully!"
      );
      Swal.fire({ 
        icon: "success", 
        title: "Deleted!", 
        text: "User deleted successfully!", 
        timer: 1500, 
        showConfirmButton: false 
      });
      fetchUsers();
    } finally {
      setActionLoading(prev => ({ ...prev, [id]: false }));
    }
  };

  // Toggle user status
  const toggleUserStatus = async (id: number, currentStatus: boolean, email: string) => {
    setActionLoading(prev => ({ ...prev, [id]: true }));
    try {
      await apiRequest(
        `${API_URL}/api/users/${id}/status`, 
        "PUT", 
        { is_active: !currentStatus }, 
        `User ${email} ${!currentStatus ? 'activated' : 'deactivated'}!`
      );
      fetchUsers();
    } finally {
      setActionLoading(prev => ({ ...prev, [id]: false }));
    }
  };

  // Start editing
  const startEditing = (user: User) => {
    setEditingId(user.user_id);
    form.setValue("email", user.email);
    form.setValue("first_name", user.first_name);
    form.setValue("last_name", user.last_name);
    form.setValue("role", user.role as "user" | "admin");
    form.setValue("password", ""); // Clear password field
  };

  // Cancel editing
  const cancelEditing = () => {
    setEditingId(null);
    form.reset({
      email: "",
      first_name: "",
      last_name: "",
      password: "",
      role: "user",
    });
  };

  // Save edit
  const handleSaveEdit = async (id: number, data: UserFormValues) => {
    setActionLoading(prev => ({ ...prev, [id]: true }));
    try {
      // Remove password if empty (for update)
      const payload = { ...data };
      if (!payload.password) {
        delete payload.password;
      }

      await apiRequest(
        `${API_URL}/api/users/${id}`, 
        "PUT", 
        payload, 
        "User updated successfully!"
      );
      setEditingId(null);
      form.reset({
        email: "",
        first_name: "",
        last_name: "",
        password: "",
        role: "user",
      });
      fetchUsers();
    } finally {
      setActionLoading(prev => ({ ...prev, [id]: false }));
    }
  };

  // Filter users based on search and filters
  const filteredUsers = users.filter(user => {
    const matchesSearch = 
      user.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      user.first_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      user.last_name.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesRole = roleFilter === "all" || user.role === roleFilter;
    const matchesStatus = statusFilter === "all" || 
      (statusFilter === "active" && user.is_active) ||
      (statusFilter === "inactive" && !user.is_active);
    
    return matchesSearch && matchesRole && matchesStatus;
  });

  useEffect(() => {
    fetchUsers();
  }, []);

  return (
    <div className="container mx-auto py-6 space-y-6">
      <Toaster position="top-right" />
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight flex items-center gap-2">
            <Users className="h-8 w-8" />
            User Management
          </h1>
          <p className="text-muted-foreground mt-2">
            Manage {users.length} system users and their permissions
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Add User Card */}
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Plus className="h-5 w-5" /> Add New User
            </CardTitle>
            <CardDescription>Create a new user account</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Form {...form}>
              <form className="space-y-4" onSubmit={form.handleSubmit(handleAddUser)}>
                <FormField control={form.control} name="email" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Email</FormLabel>
                    <FormControl>
                      <Input {...field} type="email" placeholder="user@example.com" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )} />

                <div className="grid grid-cols-2 gap-2">
                  <FormField control={form.control} name="first_name" render={({ field }) => (
                    <FormItem>
                      <FormLabel>First Name</FormLabel>
                      <FormControl>
                        <Input {...field} placeholder="John" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                  
                  <FormField control={form.control} name="last_name" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Last Name</FormLabel>
                      <FormControl>
                        <Input {...field} placeholder="Doe" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                </div>

                <FormField control={form.control} name="password" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Password</FormLabel>
                    <FormControl>
                      <Input {...field} type="password" placeholder="••••••" />
                    </FormControl>
                    <FormDescription>Minimum 6 characters</FormDescription>
                    <FormMessage />
                  </FormItem>
                )} />

                <FormField control={form.control} name="role" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Role</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="user">User</SelectItem>
                        <SelectItem value="admin">Admin</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )} />

                <Button type="submit" disabled={actionLoading.add} className="w-full">
                  {actionLoading.add ? "Adding..." : "Add User"}
                </Button>
              </form>
            </Form>
          </CardContent>
        </Card>

        {/* Users Table */}
        <Card className="lg:col-span-3">
          <CardHeader>
            <CardTitle>Users List</CardTitle>
            <CardDescription>
              Manage all system users. Found {filteredUsers.length} of {users.length} users.
            </CardDescription>
            
            {/* Filters */}
            <div className="flex flex-col sm:flex-row gap-4 mt-4">
              <div className="flex-1 relative">
                <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search users..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
              
              <Select value={roleFilter} onValueChange={setRoleFilter}>
                <SelectTrigger className="w-[140px]">
                  <SelectValue placeholder="Role" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Roles</SelectItem>
                  <SelectItem value="user">User</SelectItem>
                  <SelectItem value="admin">Admin</SelectItem>
                </SelectContent>
              </Select>

              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-[140px]">
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="inactive">Inactive</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardHeader>
          
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>User</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Joined</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  // Loading skeletons
                  Array.from({ length: 5 }).map((_, i) => (
                    <TableRow key={i}>
                      <TableCell><Skeleton className="h-4 w-32" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-40" /></TableCell>
                      <TableCell><Skeleton className="h-6 w-16" /></TableCell>
                      <TableCell><Skeleton className="h-6 w-16" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-20" /></TableCell>
                      <TableCell className="text-right">
                        <Skeleton className="h-8 w-16 ml-auto" />
                      </TableCell>
                    </TableRow>
                  ))
                ) : filteredUsers.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                      <Users className="h-12 w-12 mx-auto mb-4 opacity-50" />
                      <p>No users found</p>
                      {searchTerm || roleFilter !== "all" || statusFilter !== "all" ? (
                        <p className="text-sm">Try adjusting your filters</p>
                      ) : (
                        <p className="text-sm">Get started by adding your first user</p>
                      )}
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredUsers.map((user) => (
                    <TableRow key={user.user_id}>
                      <TableCell className="font-medium">
                        {editingId === user.user_id ? (
                          <Form {...form}>
                            <form onSubmit={form.handleSubmit(data => handleSaveEdit(user.user_id, data))} className="space-y-2">
                              <div className="flex gap-2">
                                <FormField control={form.control} name="first_name" render={({ field }) => (
                                  <FormItem className="flex-1">
                                    <FormControl>
                                      <Input {...field} className="h-8 text-sm" placeholder="First name" />
                                    </FormControl>
                                  </FormItem>
                                )} />
                                <FormField control={form.control} name="last_name" render={({ field }) => (
                                  <FormItem className="flex-1">
                                    <FormControl>
                                      <Input {...field} className="h-8 text-sm" placeholder="Last name" />
                                    </FormControl>
                                  </FormItem>
                                )} />
                              </div>
                            </form>
                          </Form>
                        ) : (
                          <div className="flex items-center gap-3">
                            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10">
                              <User className="h-4 w-4 text-primary" />
                            </div>
                            <div>
                              <div className="font-medium">
                                {user.first_name} {user.last_name}
                              </div>
                              <div className="text-xs text-muted-foreground">ID: {user.user_id}</div>
                            </div>
                          </div>
                        )}
                      </TableCell>
                      
                      <TableCell>
                        {editingId === user.user_id ? (
                          <FormField control={form.control} name="email" render={({ field }) => (
                            <FormItem>
                              <FormControl>
                                <Input {...field} className="h-8 text-sm" type="email" />
                              </FormControl>
                            </FormItem>
                          )} />
                        ) : (
                          <div className="flex items-center gap-2">
                            <Mail className="h-3 w-3 text-muted-foreground" />
                            {user.email}
                          </div>
                        )}
                      </TableCell>
                      
                      <TableCell>
                        {editingId === user.user_id ? (
                          <FormField control={form.control} name="role" render={({ field }) => (
                            <FormItem>
                              <Select onValueChange={field.onChange} defaultValue={field.value}>
                                <FormControl>
                                  <SelectTrigger className="h-8 text-sm">
                                    <SelectValue />
                                  </SelectTrigger>
                                </FormControl>
                                <SelectContent>
                                  <SelectItem value="user">User</SelectItem>
                                  <SelectItem value="admin">Admin</SelectItem>
                                </SelectContent>
                              </Select>
                            </FormItem>
                          )} />
                        ) : (
                          <Badge variant={user.role === "admin" ? "default" : "secondary"} className="text-xs">
                            <Shield className="h-3 w-3 mr-1" />
                            {user.role}
                          </Badge>
                        )}
                      </TableCell>
                      
                      <TableCell>
                        <Badge 
                          variant={user.is_active ? "default" : "secondary"} 
                          className="cursor-pointer text-xs"
                          onClick={() => !actionLoading[user.user_id] && toggleUserStatus(user.user_id, user.is_active, user.email)}
                        >
                          {user.is_active ? "Active" : "Inactive"}
                        </Badge>
                      </TableCell>
                      
                      <TableCell>
                        <div className="text-sm text-muted-foreground">
                          {new Date(user.created_at).toLocaleDateString()}
                        </div>
                      </TableCell>
                      
                      <TableCell className="text-right">
                        {editingId === user.user_id ? (
                          <div className="flex justify-end gap-1">
                            <Button 
                              size="sm" 
                              variant="ghost" 
                              onClick={form.handleSubmit(data => handleSaveEdit(user.user_id, data))}
                              disabled={actionLoading[user.user_id]}
                              className="h-8 w-8 p-0 text-green-600 hover:text-green-700 hover:bg-green-50"
                            >
                              <Check className="h-4 w-4" />
                            </Button>
                            <Button 
                              size="sm" 
                              variant="ghost" 
                              onClick={cancelEditing}
                              className="h-8 w-8 p-0 text-red-600 hover:text-red-700 hover:bg-red-50"
                            >
                              <X className="h-4 w-4" />
                            </Button>
                          </div>
                        ) : (
                          <div className="flex justify-end gap-1">
                            <Button 
                              size="sm" 
                              variant="ghost" 
                              onClick={() => startEditing(user)}
                              disabled={actionLoading[user.user_id]}
                              className="h-8 w-8 p-0"
                            >
                              <Edit className="h-4 w-4" />
                            </Button>
                            <Button 
                              size="sm" 
                              variant="ghost" 
                              onClick={() => handleDeleteUser(user.user_id, user.email)}
                              disabled={actionLoading[user.user_id]}
                              className="h-8 w-8 p-0 text-red-600 hover:text-red-700 hover:bg-red-50"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        )}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default UsersPage;