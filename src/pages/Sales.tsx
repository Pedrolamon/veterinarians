import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import axios from 'axios';

interface Product {
  id: string;
  name: string;
  description?: string;
  price: number;
  category: string;
  stock: number;
  unit: string;
}

interface Service {
  id: string;
  name: string;
  description?: string;
  price: number;
  category: string;
  duration?: number;
}

interface SaleItem {
  productId?: string;
  serviceId?: string;
  quantity: number;
  unitPrice: number;
  discount: number;
  total: number;
  product?: Product;
  service?: Service;
}

interface Sale {
  id: string;
  number: string;
  type: string;
  totalAmount: number;
  status: string;
  paymentStatus: string;
  createdAt: string;
  owner?: { name: string; email: string };
  items: SaleItem[];
  fiscalDoc?: {
    id: string;
    type: string;
    number: string;
    status: string;
  };
}

const Sales = () => {
  const [products, setProducts] = useState<Product[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [sales, setSales] = useState<Sale[]>([]);
  const [activeTab, setActiveTab] = useState('catalog');

  // Product/Service form
  const [productForm, setProductForm] = useState({
    name: '',
    description: '',
    price: '',
    category: '',
    stock: '',
    unit: 'un',
  });

  const [serviceForm, setServiceForm] = useState({
    name: '',
    description: '',
    price: '',
    category: '',
    duration: '',
  });

  // Sale form
  const [saleForm, setSaleForm] = useState({
    type: 'service',
    ownerId: '',
    discount: '0',
    paymentMethod: 'cash',
    dueDate: '',
    notes: '',
  });

  const [saleItems, setSaleItems] = useState<SaleItem[]>([]);

  useEffect(() => {
    fetchProducts();
    fetchServices();
    fetchSales();
  }, []);

  const fetchProducts = async () => {
    try {
      const response = await axios.get('http://localhost:5000/api/sales/products');
      setProducts(response.data);
    } catch (error) {
      console.error('Error fetching products:', error);
    }
  };

  const fetchServices = async () => {
    try {
      const response = await axios.get('http://localhost:5000/api/sales/services');
      setServices(response.data);
    } catch (error) {
      console.error('Error fetching services:', error);
    }
  };

  const fetchSales = async () => {
    try {
      const response = await axios.get('http://localhost:5000/api/sales/sales');
      setSales(response.data);
    } catch (error) {
      console.error('Error fetching sales:', error);
    }
  };

  const handleProductSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await axios.post('http://localhost:5000/api/sales/products', {
        ...productForm,
        price: parseFloat(productForm.price),
        stock: parseInt(productForm.stock),
      });
      setProductForm({
        name: '',
        description: '',
        price: '',
        category: '',
        stock: '',
        unit: 'un',
      });
      fetchProducts();
    } catch (error) {
      console.error('Error creating product:', error);
    }
  };

  const handleServiceSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await axios.post('http://localhost:5000/api/sales/services', {
        ...serviceForm,
        price: parseFloat(serviceForm.price),
        duration: serviceForm.duration ? parseInt(serviceForm.duration) : null,
      });
      setServiceForm({
        name: '',
        description: '',
        price: '',
        category: '',
        duration: '',
      });
      fetchServices();
    } catch (error) {
      console.error('Error creating service:', error);
    }
  };

  const addItemToSale = (item: Product | Service, type: 'product' | 'service') => {
    const existingItem = saleItems.find(si =>
      (type === 'product' && si.productId === item.id) ||
      (type === 'service' && si.serviceId === item.id)
    );

    if (existingItem) {
      setSaleItems(saleItems.map(si =>
        (type === 'product' && si.productId === item.id) ||
        (type === 'service' && si.serviceId === item.id)
          ? { ...si, quantity: si.quantity + 1, total: (si.quantity + 1) * si.unitPrice }
          : si
      ));
    } else {
      const newItem: SaleItem = {
        [type === 'product' ? 'productId' : 'serviceId']: item.id,
        quantity: 1,
        unitPrice: item.price,
        discount: 0,
        total: item.price,
        [type]: item,
      };
      setSaleItems([...saleItems, newItem]);
    }
  };

  const removeItemFromSale = (index: number) => {
    setSaleItems(saleItems.filter((_, i) => i !== index));
  };

  const updateItemQuantity = (index: number, quantity: number) => {
    setSaleItems(saleItems.map((item, i) =>
      i === index
        ? { ...item, quantity, total: quantity * item.unitPrice - item.discount }
        : item
    ));
  };

  const handleSaleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const response = await axios.post('http://localhost:5000/api/sales/sales', {
        ...saleForm,
        discount: parseFloat(saleForm.discount),
        items: saleItems,
      });
      setSaleItems([]);
      setSaleForm({
        type: 'service',
        ownerId: '',
        discount: '0',
        paymentMethod: 'cash',
        dueDate: '',
        notes: '',
      });
      fetchSales();
    } catch (error) {
      console.error('Error creating sale:', error);
    }
  };

  const generateFiscalDocument = async (saleId: string, type: 'nfse' | 'nfe') => {
    try {
      await axios.post(`http://localhost:5000/api/sales/sales/${saleId}/fiscal-document`, { type });
      fetchSales();
    } catch (error) {
      console.error('Error generating fiscal document:', error);
    }
  };

  const subtotal = saleItems.reduce((sum, item) => sum + item.total, 0);
  const discount = parseFloat(saleForm.discount) || 0;
  const total = subtotal - discount;

  return (
    <div className="p-8">
      <h1 className="text-3xl font-bold mb-8">Sales & Fiscal Management</h1>

      {/* Navigation Tabs */}
      <div className="flex space-x-4 mb-8">
        <Button
          variant={activeTab === 'catalog' ? 'default' : 'outline'}
          onClick={() => setActiveTab('catalog')}
        >
          Product/Service Catalog
        </Button>
        <Button
          variant={activeTab === 'newsale' ? 'default' : 'outline'}
          onClick={() => setActiveTab('newsale')}
        >
          New Sale
        </Button>
        <Button
          variant={activeTab === 'sales' ? 'default' : 'outline'}
          onClick={() => setActiveTab('sales')}
        >
          Sales History
        </Button>
        <Button
          variant={activeTab === 'fiscal' ? 'default' : 'outline'}
          onClick={() => setActiveTab('fiscal')}
        >
          Fiscal Documents
        </Button>
      </div>

      {/* Product/Service Catalog Tab */}
      {activeTab === 'catalog' && (
        <div className="space-y-8">
          {/* Add Product Form */}
          <Card>
            <CardHeader>
              <CardTitle>Add Product</CardTitle>
              <CardDescription>Add new products to the catalog</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleProductSubmit} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="productName">Name</Label>
                    <Input
                      id="productName"
                      value={productForm.name}
                      onChange={(e) => setProductForm({...productForm, name: e.target.value})}
                      required
                    />
                  </div>
                  <div>
                    <Label htmlFor="productPrice">Price</Label>
                    <Input
                      id="productPrice"
                      type="number"
                      step="0.01"
                      value={productForm.price}
                      onChange={(e) => setProductForm({...productForm, price: e.target.value})}
                      required
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="productCategory">Category</Label>
                    <Input
                      id="productCategory"
                      value={productForm.category}
                      onChange={(e) => setProductForm({...productForm, category: e.target.value})}
                      required
                    />
                  </div>
                  <div>
                    <Label htmlFor="productStock">Stock</Label>
                    <Input
                      id="productStock"
                      type="number"
                      value={productForm.stock}
                      onChange={(e) => setProductForm({...productForm, stock: e.target.value})}
                      required
                    />
                  </div>
                </div>
                <div>
                  <Label htmlFor="productDescription">Description</Label>
                  <Input
                    id="productDescription"
                    value={productForm.description}
                    onChange={(e) => setProductForm({...productForm, description: e.target.value})}
                  />
                </div>
                <Button type="submit">Add Product</Button>
              </form>
            </CardContent>
          </Card>

          {/* Add Service Form */}
          <Card>
            <CardHeader>
              <CardTitle>Add Service</CardTitle>
              <CardDescription>Add new services to the catalog</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleServiceSubmit} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="serviceName">Name</Label>
                    <Input
                      id="serviceName"
                      value={serviceForm.name}
                      onChange={(e) => setServiceForm({...serviceForm, name: e.target.value})}
                      required
                    />
                  </div>
                  <div>
                    <Label htmlFor="servicePrice">Price</Label>
                    <Input
                      id="servicePrice"
                      type="number"
                      step="0.01"
                      value={serviceForm.price}
                      onChange={(e) => setServiceForm({...serviceForm, price: e.target.value})}
                      required
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="serviceCategory">Category</Label>
                    <Input
                      id="serviceCategory"
                      value={serviceForm.category}
                      onChange={(e) => setServiceForm({...serviceForm, category: e.target.value})}
                      required
                    />
                  </div>
                  <div>
                    <Label htmlFor="serviceDuration">Duration (minutes)</Label>
                    <Input
                      id="serviceDuration"
                      type="number"
                      value={serviceForm.duration}
                      onChange={(e) => setServiceForm({...serviceForm, duration: e.target.value})}
                    />
                  </div>
                </div>
                <div>
                  <Label htmlFor="serviceDescription">Description</Label>
                  <Input
                    id="serviceDescription"
                    value={serviceForm.description}
                    onChange={(e) => setServiceForm({...serviceForm, description: e.target.value})}
                  />
                </div>
                <Button type="submit">Add Service</Button>
              </form>
            </CardContent>
          </Card>

          {/* Products List */}
          <Card>
            <CardHeader>
              <CardTitle>Products</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {products.map((product) => (
                  <div key={product.id} className="border rounded p-4">
                    <h3 className="font-medium">{product.name}</h3>
                    <p className="text-sm text-gray-600">{product.description}</p>
                    <p className="text-lg font-bold text-green-600">R$ {product.price.toFixed(2)}</p>
                    <p className="text-sm">Stock: {product.stock} {product.unit}</p>
                    <Button
                      size="sm"
                      className="mt-2"
                      onClick={() => addItemToSale(product, 'product')}
                    >
                      Add to Sale
                    </Button>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Services List */}
          <Card>
            <CardHeader>
              <CardTitle>Services</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {services.map((service) => (
                  <div key={service.id} className="border rounded p-4">
                    <h3 className="font-medium">{service.name}</h3>
                    <p className="text-sm text-gray-600">{service.description}</p>
                    <p className="text-lg font-bold text-green-600">R$ {service.price.toFixed(2)}</p>
                    {service.duration && (
                      <p className="text-sm">Duration: {service.duration} min</p>
                    )}
                    <Button
                      size="sm"
                      className="mt-2"
                      onClick={() => addItemToSale(service, 'service')}
                    >
                      Add to Sale
                    </Button>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* New Sale Tab */}
      {activeTab === 'newsale' && (
        <div className="space-y-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Sale Items */}
            <Card>
              <CardHeader>
                <CardTitle>Sale Items</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {saleItems.map((item, index) => (
                    <div key={index} className="flex justify-between items-center p-4 border rounded">
                      <div>
                        <p className="font-medium">
                          {item.product?.name || item.service?.name}
                        </p>
                        <p className="text-sm text-gray-600">
                          R$ {item.unitPrice.toFixed(2)} each
                        </p>
                      </div>
                      <div className="flex items-center space-x-2">
                        <Input
                          type="number"
                          min="1"
                          value={item.quantity}
                          onChange={(e) => updateItemQuantity(index, parseInt(e.target.value))}
                          className="w-20"
                        />
                        <p className="font-bold">R$ {item.total.toFixed(2)}</p>
                        <Button
                          size="sm"
                          variant="destructive"
                          onClick={() => removeItemFromSale(index)}
                        >
                          Remove
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Sale Summary */}
            <Card>
              <CardHeader>
                <CardTitle>Sale Summary</CardTitle>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleSaleSubmit} className="space-y-4">
                  <div>
                    <Label htmlFor="saleType">Sale Type</Label>
                    <select
                      id="saleType"
                      value={saleForm.type}
                      onChange={(e) => setSaleForm({...saleForm, type: e.target.value})}
                      className="w-full p-2 border rounded"
                    >
                      <option value="service">Service</option>
                      <option value="product">Product</option>
                    </select>
                  </div>
                  <div>
                    <Label htmlFor="ownerId">Client ID</Label>
                    <Input
                      id="ownerId"
                      value={saleForm.ownerId}
                      onChange={(e) => setSaleForm({...saleForm, ownerId: e.target.value})}
                      placeholder="Enter client ID"
                    />
                  </div>
                  <div>
                    <Label htmlFor="discount">Discount</Label>
                    <Input
                      id="discount"
                      type="number"
                      step="0.01"
                      value={saleForm.discount}
                      onChange={(e) => setSaleForm({...saleForm, discount: e.target.value})}
                    />
                  </div>
                  <div>
                    <Label htmlFor="paymentMethod">Payment Method</Label>
                    <select
                      id="paymentMethod"
                      value={saleForm.paymentMethod}
                      onChange={(e) => setSaleForm({...saleForm, paymentMethod: e.target.value})}
                      className="w-full p-2 border rounded"
                    >
                      <option value="cash">Cash</option>
                      <option value="card">Card</option>
                      <option value="transfer">Bank Transfer</option>
                    </select>
                  </div>
                  <div>
                    <Label htmlFor="dueDate">Due Date</Label>
                    <Input
                      id="dueDate"
                      type="date"
                      value={saleForm.dueDate}
                      onChange={(e) => setSaleForm({...saleForm, dueDate: e.target.value})}
                    />
                  </div>
                  <div className="border-t pt-4">
                    <div className="flex justify-between">
                      <span>Subtotal:</span>
                      <span>R$ {subtotal.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Discount:</span>
                      <span>-R$ {discount.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between font-bold text-lg">
                      <span>Total:</span>
                      <span>R$ {total.toFixed(2)}</span>
                    </div>
                  </div>
                  <Button type="submit" className="w-full" disabled={saleItems.length === 0}>
                    Complete Sale
                  </Button>
                </form>
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      {/* Sales History Tab */}
      {activeTab === 'sales' && (
        <Card>
          <CardHeader>
            <CardTitle>Sales History</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {sales.map((sale) => (
                <div key={sale.id} className="flex justify-between items-center p-4 border rounded">
                  <div>
                    <p className="font-medium">Sale #{sale.number}</p>
                    <p className="text-sm text-gray-600">
                      {sale.type} • {new Date(sale.createdAt).toLocaleDateString()}
                    </p>
                    {sale.owner && (
                      <p className="text-sm text-gray-600">Client: {sale.owner.name}</p>
                    )}
                  </div>
                  <div className="text-right">
                    <p className="font-bold">R$ {sale.totalAmount.toFixed(2)}</p>
                    <p className={`text-sm ${sale.paymentStatus === 'paid' ? 'text-green-600' : 'text-red-600'}`}>
                      {sale.paymentStatus}
                    </p>
                    {sale.fiscalDoc ? (
                      <p className="text-sm text-blue-600">
                        Fiscal: {sale.fiscalDoc.type.toUpperCase()} #{sale.fiscalDoc.number}
                      </p>
                    ) : (
                      <div className="flex space-x-2 mt-2">
                        <Button
                          size="sm"
                          onClick={() => generateFiscalDocument(sale.id, 'nfse')}
                        >
                          Generate NFS-e
                        </Button>
                        <Button
                          size="sm"
                          onClick={() => generateFiscalDocument(sale.id, 'nfe')}
                        >
                          Generate NF-e
                        </Button>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Fiscal Documents Tab */}
      {activeTab === 'fiscal' && (
        <Card>
          <CardHeader>
            <CardTitle>Fiscal Documents</CardTitle>
            <CardDescription>Manage NFS-e and NF-e documents</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {sales
                .filter(sale => sale.fiscalDoc)
                .map((sale) => (
                  <div key={sale.id} className="flex justify-between items-center p-4 border rounded">
                    <div>
                      <p className="font-medium">
                        {sale.fiscalDoc!.type.toUpperCase()} #{sale.fiscalDoc!.number}
                      </p>
                      <p className="text-sm text-gray-600">
                        Sale #{sale.number} • {new Date(sale.createdAt).toLocaleDateString()}
                      </p>
                      {sale.owner && (
                        <p className="text-sm text-gray-600">Client: {sale.owner.name}</p>
                      )}
                    </div>
                    <div className="text-right">
                      <p className="font-bold">R$ {sale.totalAmount.toFixed(2)}</p>
                      <p className={`text-sm ${sale.fiscalDoc!.status === 'authorized' ? 'text-green-600' : 'text-yellow-600'}`}>
                        {sale.fiscalDoc!.status}
                      </p>
                      <Button
                        size="sm"
                        className="mt-2"
                        onClick={() => {
                          // In a real implementation, this would download or display the XML
                          alert('XML content would be downloaded/displayed here');
                        }}
                      >
                        View XML
                      </Button>
                    </div>
                  </div>
                ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default Sales;
