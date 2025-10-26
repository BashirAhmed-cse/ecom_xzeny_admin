// app/admin/orders/page.tsx
"use client";

import { useEffect, useState, useMemo } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Search,
  Eye,
  Download,
  Truck,
  CheckCircle,
  XCircle,
  Clock,
  ShoppingCart,
  User,
  Mail,
  Phone,
  MapPin,
  Package,
  CreditCard,
  Calendar,
  RotateCcw
} from "lucide-react";
import { toast, Toaster } from "react-hot-toast";
import Swal from "sweetalert2";
import { Skeleton } from "@/components/ui/skeleton";

interface Order {
  order_id: number;
  user_id: number;
  total_amount: number;
  status: 'pending' | 'processing' | 'shipped' | 'delivered' | 'cancelled';
  tracking_number: string;
  created_at: string;
  updated_at: string;
  shipping_street?: string;
  shipping_city?: string;
  shipping_state?: string;
  shipping_country?: string;
  shipping_postal_code?: string;
  billing_street?: string;
  billing_city?: string;
  billing_state?: string;
  billing_country?: string;
  billing_postal_code?: string;
  items: OrderItem[];
  customer?: {
    email: string;
    first_name: string;
    last_name: string;
    phone?: string;
  };
}

interface OrderItem {
  order_item_id: number;
  order_id: number;
  variant_id: number;
  quantity: number;
  unit_price: number;
  product_name: string;
  base_name?: string;
  image_url?: string;
  size?: string;
  color?: string;
  material?: string;
  sku?: string;
}

const OrdersPage = () => {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState<{ [key: string]: boolean }>({});
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [viewModalOpen, setViewModalOpen] = useState(false);

  const API_URL = process.env.NEXT_PUBLIC_API_URL;

  // API request helper function - SAME PATTERN AS CATEGORIES
  const apiRequest = async (url: string, method: string, body?: any, successMessage?: string) => {
    try {
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: body ? JSON.stringify(body) : undefined,
      });
      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.error || `Failed to ${method.toLowerCase()} order`);
      }
      if (successMessage) toast.success(successMessage);
      return res;
    } catch (err: any) {
      console.error(err);
      toast.error(err.message || "An error occurred.");
      throw err;
    }
  };

  // Fetch orders - SAME PATTERN AS CATEGORIES
  const fetchOrders = async () => {
    if (!API_URL) return toast.error("API URL not configured");
    setLoading(true);
    try {
      const res = await apiRequest(`${API_URL}/api/orders`, "GET");
      const data = await res.json();
      setOrders(Array.isArray(data) ? data : data.orders || []);
    } finally {
      setLoading(false);
    }
  };

  // Update order status - SAME PATTERN AS CATEGORIES
  const updateOrderStatus = async (id: number, newStatus: Order['status']) => {
    setActionLoading(prev => ({ ...prev, [id]: true }));
    try {
      await apiRequest(
        `${API_URL}/api/orders/${id}/status`, 
        "PUT", 
        { status: newStatus }, 
        `Order status updated to ${newStatus}!`
      );
      fetchOrders();
    } finally {
      setActionLoading(prev => ({ ...prev, [id]: false }));
    }
  };

  // Cancel order - SAME PATTERN AS CATEGORIES DELETE
  const cancelOrder = async (id: number) => {
    const result = await Swal.fire({
      title: "Are you sure?",
      text: "This order will be cancelled!",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#d33",
      cancelButtonColor: "#3085d6",
      confirmButtonText: "Yes, cancel it!",
      cancelButtonText: "Cancel",
    });
    if (!result.isConfirmed) return;

    setActionLoading(prev => ({ ...prev, [id]: true }));
    try {
      await apiRequest(`${API_URL}/api/orders/${id}/cancel`, "PATCH");
      Swal.fire({ 
        icon: "success", 
        title: "Cancelled!", 
        text: "Order cancelled successfully!", 
        timer: 1500, 
        showConfirmButton: false 
      });
      fetchOrders();
    } finally {
      setActionLoading(prev => ({ ...prev, [id]: false }));
    }
  };

  // View order details
  const handleViewOrder = (order: Order) => {
    setSelectedOrder(order);
    setViewModalOpen(true);
  };

  // Filter orders - SAME PATTERN AS CATEGORIES
  const filteredOrders = orders.filter(order => {
    const matchesSearch = 
      order.tracking_number.toLowerCase().includes(searchTerm.toLowerCase()) ||
      order.order_id.toString().includes(searchTerm) ||
      (order.customer?.email?.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (order.customer?.first_name?.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (order.customer?.last_name?.toLowerCase().includes(searchTerm.toLowerCase()));
    
    const matchesStatus = statusFilter === "all" || order.status === statusFilter;
    
    return matchesSearch && matchesStatus;
  });

  // Get status badge variant
  const getStatusVariant = (status: Order['status']) => {
    switch (status) {
      case 'pending': return 'secondary';
      case 'processing': return 'default';
      case 'shipped': return 'default';
      case 'delivered': return 'default';
      case 'cancelled': return 'destructive';
      default: return 'secondary';
    }
  };

  // Get status icon
  const getStatusIcon = (status: Order['status']) => {
    switch (status) {
      case 'pending': return <Clock className="h-3 w-3 mr-1" />;
      case 'processing': return <Package className="h-3 w-3 mr-1" />;
      case 'shipped': return <Truck className="h-3 w-3 mr-1" />;
      case 'delivered': return <CheckCircle className="h-3 w-3 mr-1" />;
      case 'cancelled': return <XCircle className="h-3 w-3 mr-1" />;
      default: return <Clock className="h-3 w-3 mr-1" />;
    }
  };

  // Format address
  const formatAddress = (order: Order, type: 'shipping' | 'billing') => {
    const street = order[`${type}_street`];
    const city = order[`${type}_city`];
    const state = order[`${type}_state`];
    const country = order[`${type}_country`];
    const postalCode = order[`${type}_postal_code`];

    if (!street) return "No address provided";

    const addressParts = [street, city, state, postalCode, country].filter(Boolean);
    return addressParts.join(', ');
  };

  // Get product display name
  const getProductDisplayName = (item: OrderItem) => {
    return item.product_name || item.base_name || `Product #${item.variant_id}`;
  };

  // Get variant details
  const getVariantDetails = (item: OrderItem) => {
    const details = [];
    if (item.color) details.push(item.color);
    if (item.size) details.push(item.size);
    if (item.material) details.push(item.material);
    return details.join(' • ') || 'Standard';
  };

  useEffect(() => {
    fetchOrders();
  }, []);

  // Orders list using useMemo - SAME PATTERN AS CATEGORIES
  const ordersList = useMemo(() => filteredOrders.map((order) => (
    <TableRow key={order.order_id} className="group">
      <TableCell className="font-medium">
        #{order.order_id}
      </TableCell>
      
      <TableCell>
        <div>
          <div className="font-medium text-sm">
            {order.customer?.first_name} {order.customer?.last_name}
          </div>
          <div className="text-xs text-muted-foreground">
            {order.customer?.email}
          </div>
          <div className="text-xs text-muted-foreground">
            User ID: {order.user_id}
          </div>
        </div>
      </TableCell>
      
      <TableCell>
        <div className="font-semibold">
          ${order.total_amount.toFixed(2)}
        </div>
        <div className="text-xs text-muted-foreground">
          {order.items.length} item(s)
        </div>
      </TableCell>
      
      <TableCell>
        <div className="flex flex-col gap-1">
          <Badge 
            variant={getStatusVariant(order.status)} 
            className="text-xs w-fit"
          >
            {getStatusIcon(order.status)}
            {order.status.charAt(0).toUpperCase() + order.status.slice(1)}
          </Badge>
          
          {/* Status Update Dropdown - SIMILAR TO CATEGORIES STATUS TOGGLE */}
          <Select
            value={order.status}
            onValueChange={(value: Order['status']) => 
              updateOrderStatus(order.order_id, value)
            }
            disabled={actionLoading[order.order_id]}
          >
            <SelectTrigger className="h-6 text-xs w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="pending">Pending</SelectItem>
              <SelectItem value="processing">Processing</SelectItem>
              <SelectItem value="shipped">Shipped</SelectItem>
              <SelectItem value="delivered">Delivered</SelectItem>
              <SelectItem value="cancelled">Cancelled</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </TableCell>
      
      <TableCell>
        <div className="text-sm font-mono text-blue-600">
          {order.tracking_number}
        </div>
      </TableCell>
      
      <TableCell>
        <div className="text-sm">
          <div className="text-xs text-muted-foreground">
            {new Date(order.created_at).toLocaleDateString()}
          </div>
          <div className="text-xs text-muted-foreground">
            {new Date(order.created_at).toLocaleTimeString()}
          </div>
        </div>
      </TableCell>
      
      <TableCell className="text-right">
        <div className="flex justify-end gap-1">
          <Button 
            size="sm" 
            variant="ghost"
            onClick={() => handleViewOrder(order)}
            className="h-8 w-8 p-0"
          >
            <Eye className="h-4 w-4" />
          </Button>
          {order.status !== 'cancelled' && order.status !== 'delivered' && (
            <Button 
              size="sm" 
              variant="ghost"
              onClick={() => cancelOrder(order.order_id)}
              disabled={actionLoading[order.order_id]}
              className="h-8 w-8 p-0 text-red-600 hover:text-red-700 hover:bg-red-50"
            >
              <XCircle className="h-4 w-4" />
            </Button>
          )}
        </div>
      </TableCell>
    </TableRow>
  )), [filteredOrders, actionLoading]);

  return (
    <div className="container mx-auto py-6 space-y-6">
      <Toaster position="top-right" />
      
      {/* Header - SAME PATTERN AS CATEGORIES */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight flex items-center gap-2">
            <ShoppingCart className="h-8 w-8" />
            Order Management
          </h1>
          <p className="text-muted-foreground mt-2">
            Manage {orders.length} orders and track their status
          </p>
        </div>
        
        <div className="flex gap-2">
          <Button 
            variant="outline" 
            className="flex items-center gap-2"
            onClick={fetchOrders}
            disabled={loading}
          >
            <RotateCcw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
          <Button className="flex items-center gap-2">
            <Download className="h-4 w-4" />
            Export
          </Button>
        </div>
      </div>

      {/* Orders Table */}
      <Card>
        <CardHeader>
          <CardTitle>Orders List</CardTitle>
          <CardDescription>
            Manage all customer orders. Found {filteredOrders.length} of {orders.length} orders.
          </CardDescription>
          
          {/* Filters - SAME PATTERN AS CATEGORIES */}
          <div className="flex flex-col sm:flex-row gap-4 mt-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search by order ID, tracking, or customer..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
            
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-[160px]">
                <SelectValue placeholder="Order Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="pending">Pending</SelectItem>
                <SelectItem value="processing">Processing</SelectItem>
                <SelectItem value="shipped">Shipped</SelectItem>
                <SelectItem value="delivered">Delivered</SelectItem>
                <SelectItem value="cancelled">Cancelled</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Order ID</TableHead>
                <TableHead>Customer</TableHead>
                <TableHead>Amount</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Tracking</TableHead>
                <TableHead>Date</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                // Loading skeletons - SAME PATTERN AS CATEGORIES
                Array.from({ length: 5 }).map((_, i) => (
                  <TableRow key={i}>
                    <TableCell><Skeleton className="h-4 w-20" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-32" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-16" /></TableCell>
                    <TableCell><Skeleton className="h-6 w-20" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                    <TableCell className="text-right">
                      <Skeleton className="h-8 w-16 ml-auto" />
                    </TableCell>
                  </TableRow>
                ))
              ) : filteredOrders.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                    <ShoppingCart className="h-12 w-12 mx-auto mb-4 opacity-50" />
                    <p>No orders found</p>
                    {searchTerm || statusFilter !== "all" ? (
                      <p className="text-sm">Try adjusting your filters</p>
                    ) : (
                      <p className="text-sm">No orders have been placed yet</p>
                    )}
                  </TableCell>
                </TableRow>
              ) : (
                ordersList
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Order Details Modal */}
      <Dialog open={viewModalOpen} onOpenChange={setViewModalOpen}>
        <DialogContent className="max-w-6xl max-h-[90vh] overflow-y-auto">
          {selectedOrder && (
            <>
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2">
                  <ShoppingCart className="h-5 w-5" />
                  Order #{selectedOrder.order_id}
                </DialogTitle>
                <DialogDescription>
                  Tracking: {selectedOrder.tracking_number} • 
                  Placed on {new Date(selectedOrder.created_at).toLocaleDateString()} • 
                  Last updated: {new Date(selectedOrder.updated_at).toLocaleDateString()}
                </DialogDescription>
              </DialogHeader>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Customer Information */}
                <Card className="lg:col-span-1">
                  <CardHeader>
                    <CardTitle className="text-lg flex items-center gap-2">
                      <User className="h-4 w-4" />
                      Customer Information
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div>
                      <label className="text-sm font-medium">Customer ID</label>
                      <p className="text-sm font-mono">{selectedOrder.user_id}</p>
                    </div>
                    <div>
                      <label className="text-sm font-medium">Name</label>
                      <p className="text-sm">
                        {selectedOrder.customer?.first_name} {selectedOrder.customer?.last_name}
                      </p>
                    </div>
                    <div>
                      <label className="text-sm font-medium">Email</label>
                      <p className="text-sm flex items-center gap-1">
                        <Mail className="h-3 w-3" />
                        {selectedOrder.customer?.email}
                      </p>
                    </div>
                    {selectedOrder.customer?.phone && (
                      <div>
                        <label className="text-sm font-medium">Phone</label>
                        <p className="text-sm flex items-center gap-1">
                          <Phone className="h-3 w-3" />
                          {selectedOrder.customer.phone}
                        </p>
                      </div>
                    )}
                  </CardContent>
                </Card>

                {/* Order Summary */}
                <Card className="lg:col-span-1">
                  <CardHeader>
                    <CardTitle className="text-lg flex items-center gap-2">
                      <CreditCard className="h-4 w-4" />
                      Order Summary
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div className="flex justify-between">
                      <span className="text-sm">Status:</span>
                      <Badge variant={getStatusVariant(selectedOrder.status)}>
                        {getStatusIcon(selectedOrder.status)}
                        {selectedOrder.status}
                      </Badge>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm">Tracking Number:</span>
                      <span className="text-sm font-mono">{selectedOrder.tracking_number}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm">Total Amount:</span>
                      <span className="text-sm font-semibold">
                        ${selectedOrder.total_amount.toFixed(2)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm">Order Date:</span>
                      <span className="text-sm">
                        {new Date(selectedOrder.created_at).toLocaleDateString()}
                      </span>
                    </div>
                  </CardContent>
                </Card>

                {/* Address Information */}
                <Card className="lg:col-span-1">
                  <CardHeader>
                    <CardTitle className="text-lg flex items-center gap-2">
                      <MapPin className="h-4 w-4" />
                      Address Information
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div>
                      <h4 className="text-sm font-medium mb-2">Shipping Address</h4>
                      <p className="text-sm flex items-start gap-1">
                        <Truck className="h-3 w-3 mt-0.5 flex-shrink-0" />
                        <span>{formatAddress(selectedOrder, 'shipping')}</span>
                      </p>
                    </div>
                    <div>
                      <h4 className="text-sm font-medium mb-2">Billing Address</h4>
                      <p className="text-sm flex items-start gap-1">
                        <CreditCard className="h-3 w-3 mt-0.5 flex-shrink-0" />
                        <span>{formatAddress(selectedOrder, 'billing')}</span>
                      </p>
                    </div>
                  </CardContent>
                </Card>

                {/* Order Items */}
                <Card className="lg:col-span-3">
                  <CardHeader>
                    <CardTitle className="text-lg flex items-center gap-2">
                      <Package className="h-4 w-4" />
                      Order Items ({selectedOrder.items.length})
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Product</TableHead>
                          <TableHead>Variant Details</TableHead>
                          <TableHead>SKU</TableHead>
                          <TableHead>Quantity</TableHead>
                          <TableHead>Unit Price</TableHead>
                          <TableHead className="text-right">Total</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {selectedOrder.items.map((item) => (
                          <TableRow key={item.order_item_id}>
                            <TableCell className="font-medium">
                              {getProductDisplayName(item)}
                            </TableCell>
                            <TableCell>
                              <div className="text-sm">
                                {getVariantDetails(item)}
                              </div>
                              <div className="text-xs text-muted-foreground">
                                Variant ID: {item.variant_id}
                              </div>
                            </TableCell>
                            <TableCell>
                              <code className="text-xs bg-muted px-1 py-0.5 rounded">
                                {item.sku || 'N/A'}
                              </code>
                            </TableCell>
                            <TableCell>{item.quantity}</TableCell>
                            <TableCell>${item.unit_price.toFixed(2)}</TableCell>
                            <TableCell className="text-right font-medium">
                              ${(item.quantity * item.unit_price).toFixed(2)}
                            </TableCell>
                          </TableRow>
                        ))}
                        <TableRow>
                          <TableCell colSpan={5} className="text-right font-medium">
                            Order Total:
                          </TableCell>
                          <TableCell className="text-right font-semibold text-lg">
                            ${selectedOrder.total_amount.toFixed(2)}
                          </TableCell>
                        </TableRow>
                      </TableBody>
                    </Table>
                  </CardContent>
                </Card>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default OrdersPage;