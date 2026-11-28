import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { apiClient } from '../services/api';
import { Product, Category, InventoryAlerts } from '../types/catalog';

export const InventoryView: React.FC = () => {
  const { token, user } = useAuth();
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [alerts, setAlerts] = useState<InventoryAlerts | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [search, setSearch] = useState<string>('');
  const [selectedCategory, setSelectedCategory] = useState<string>('');
  const [showOnlyAlerts, setShowOnlyAlerts] = useState<boolean>(false);

  // Modal Crear / Editar Producto
  const [isProductModalOpen, setIsProductModalOpen] = useState<boolean>(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [pCategoryId, setPCategoryId] = useState<string>('');
  const [pSku, setPSku] = useState<string>('');
  const [pBarcode, setPBarcode] = useState<string>('');
  const [pName, setPName] = useState<string>('');
  const [pDescription, setPDescription] = useState<string>('');
  const [pUnit, setPUnit] = useState<string>('UNIDAD');
  const [pCostPrice, setPCostPrice] = useState<string>('');
  const [pSalePrice, setPSalePrice] = useState<string>('');
  const [pTaxRate, setPTaxRate] = useState<number>(0);
  const [pMinStock, setPMinStock] = useState<string>('5');
  const [pLocationShelf, setPLocationShelf] = useState<string>('');
  const [pInitialStock, setPInitialStock] = useState<string>('');
  const [productSubmitting, setProductSubmitting] = useState<boolean>(false);
  const [productError, setProductError] = useState<string | null>(null);

  // Modal Crear / Editar Categoría
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState<boolean>(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [cName, setCName] = useState<string>('');
  const [cIcon, setCIcon] = useState<string>('category');
  const [categorySubmitting, setCategorySubmitting] = useState<boolean>(false);
  const [categoryError, setCategoryError] = useState<string | null>(null);

  // Modal de ajuste
  const [adjustModalProduct, setAdjustModalProduct] = useState<Product | null>(null);
  const [adjustQty, setAdjustQty] = useState<string>('');
  const [adjustType, setAdjustType] = useState<'AJUSTE_CONTEO' | 'AJUSTE_MERMA_VENCIMIENTO'>('AJUSTE_CONTEO');
  const [adjustNotes, setAdjustNotes] = useState<string>('');
  const [adjustSubmitting, setAdjustSubmitting] = useState<boolean>(false);
  const [adjustError, setAdjustError] = useState<string | null>(null);

  const canManage = user?.role === 'ADMINISTRADOR' || user?.role === 'ALMACENISTA';

  const loadData = async () => {
    if (!token) return;
    try {
      setLoading(true);
      const [prodsData, catsData, alertsData] = await Promise.all([
        apiClient.get<Product[]>('/catalog/products', token),
        apiClient.get<Category[]>('/catalog/categories', token),
        apiClient.get<InventoryAlerts>('/catalog/inventory/alerts', token),
      ]);
      setProducts(prodsData);
      setCategories(catsData);
      setAlerts(alertsData);
      if (catsData.length > 0 && !pCategoryId) {
        setPCategoryId(catsData[0].id);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [token]);

  const openCreateProductModal = () => {
    setEditingProduct(null);
    setPSku('');
    setPBarcode('');
    setPName('');
    setPDescription('');
    setPUnit('UNIDAD');
    setPCostPrice('');
    setPSalePrice('');
    setPTaxRate(0);
    setPMinStock('5');
    setPLocationShelf('');
    setPInitialStock('');
    setProductError(null);
    if (categories.length > 0 && !pCategoryId) {
      setPCategoryId(categories[0].id);
    }
    setIsProductModalOpen(true);
  };

  const openEditProductModal = (p: Product) => {
    setEditingProduct(p);
    setPCategoryId(p.category.id);
    setPSku(p.sku);
    setPBarcode(p.barcode || '');
    setPName(p.name);
    setPDescription(p.description || '');
    setPUnit(p.unitOfMeasure || 'UNIDAD');
    setPCostPrice(String(p.costPrice));
    setPSalePrice(String(p.salePrice));
    setPTaxRate(p.taxRate);
    setPMinStock(String(p.minStock));
    setPLocationShelf(p.locationShelf || '');
    setPInitialStock('');
    setProductError(null);
    setIsProductModalOpen(true);
  };

  const handleCreateOrUpdateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;

    try {
      setProductSubmitting(true);
      setProductError(null);
      const payload: any = {
        categoryId: pCategoryId,
        sku: pSku,
        barcode: pBarcode || undefined,
        name: pName,
        description: pDescription || undefined,
        unitOfMeasure: pUnit,
        costPrice: Number(pCostPrice) || 0,
        salePrice: Number(pSalePrice) || 0,
        taxRate: Number(pTaxRate),
        minStock: Number(pMinStock) || 0,
        locationShelf: pLocationShelf || undefined,
      };

      if (editingProduct) {
        await apiClient.patch(`/catalog/products/${editingProduct.id}`, payload, token);
      } else {
        payload.initialStock = Number(pInitialStock) || 0;
        await apiClient.post('/catalog/products', payload, token);
      }

      setIsProductModalOpen(false);
      await loadData();
    } catch (err: any) {
      setProductError(err.message || 'Error al guardar producto');
    } finally {
      setProductSubmitting(false);
    }
  };

  const openCreateCategoryModal = () => {
    setEditingCategory(null);
    setCName('');
    setCIcon('category');
    setCategoryError(null);
    setIsCategoryModalOpen(true);
  };

  const openEditCategoryModal = (cat: Category) => {
    setEditingCategory(cat);
    setCName(cat.name);
    setCIcon(cat.icon || 'category');
    setCategoryError(null);
    setIsCategoryModalOpen(true);
  };

  const handleCreateOrUpdateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;

    try {
      setCategorySubmitting(true);
      setCategoryError(null);
      if (editingCategory) {
        await apiClient.patch(
          `/catalog/categories/${editingCategory.id}`,
          { name: cName, icon: cIcon || 'category' },
          token,
        );
      } else {
        await apiClient.post(
          '/catalog/categories',
          { name: cName, icon: cIcon || 'category' },
          token,
        );
      }

      setIsCategoryModalOpen(false);
      await loadData();
    } catch (err: any) {
      setCategoryError(err.message || 'Error al guardar categoría');
    } finally {
      setCategorySubmitting(false);
    }
  };

  const handleAdjustSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adjustModalProduct || !token) return;
    try {
      setAdjustSubmitting(true);
      setAdjustError(null);
      await apiClient.post(
        '/catalog/inventory/adjust',
        {
          productId: adjustModalProduct.id,
          quantity: Number(adjustQty),
          movementType: adjustType,
          notes: adjustNotes,
        },
        token,
      );
      setAdjustModalProduct(null);
      setAdjustQty('');
      setAdjustNotes('');
      await loadData();
    } catch (err: any) {
      setAdjustError(err.message || 'Error al aplicar ajuste');
    } finally {
      setAdjustSubmitting(false);
    }
  };

  const filteredProducts = products.filter((p) => {
    const matchesSearch =
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.sku.toLowerCase().includes(search.toLowerCase()) ||
      (p.barcode && p.barcode.includes(search));

    const matchesCategory = selectedCategory ? p.category.id === selectedCategory : true;
    const matchesAlerts = showOnlyAlerts ? p.stock.status === 'LOW' || p.stock.status === 'OUT_OF_STOCK' : true;

    return matchesSearch && matchesCategory && matchesAlerts;
  });

  return (
    <div className="flex flex-col gap-6 max-w-7xl mx-auto">
      {/* Encabezado y Acciones */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold text-primary uppercase tracking-wider">
            Control de Catálogo y Stock
          </span>
          <h1 className="text-3xl font-extrabold text-on-surface tracking-tight mt-1">
            Inventario de Productos
          </h1>
          <p className="text-xs text-on-surface-variant font-medium mt-0.5">
            Crea categorías, registra productos y gestiona existencias con semáforo preventivo
          </p>
        </div>

        {canManage && (
          <div className="flex items-center gap-2">
            <button
              onClick={openCreateCategoryModal}
              className="px-4 py-2.5 rounded-full bg-surface-container-low hover:bg-surface-container text-on-surface text-xs font-bold transition-all flex items-center gap-1.5"
            >
              <span className="material-symbols-outlined text-[18px]">bookmark_add</span>
              <span>Nueva Categoría</span>
            </button>
            <button
              onClick={openCreateProductModal}
              className="px-5 py-2.5 rounded-full bg-primary-container text-on-primary text-xs font-bold shadow-cloud-hover hover:bg-primary transition-all flex items-center gap-2"
            >
              <span className="material-symbols-outlined text-[18px]">add_box</span>
              <span>Crear Producto</span>
            </button>
          </div>
        )}
      </div>

      {/* Alerta Destacada de Lotes Críticos */}
      {alerts && alerts.expiringCount > 0 && (
        <div className="p-4 rounded-3xl bg-warning/10 border border-warning/30 flex items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <span className="material-symbols-outlined text-warning text-[24px] mt-0.5">warning</span>
            <div>
              <h3 className="text-xs font-bold text-on-surface uppercase tracking-wider">
                Lotes con Vencimiento Crítico (≤ 7 días)
              </h3>
              <p className="text-xs text-on-surface-variant mt-1">
                {alerts.expiringBatches.map((b) => (
                  <span key={b.id} className="inline-block mr-3">
                    <strong>{b.productName}</strong> (Lote: {b.batchNumber}) — Vence en{' '}
                    <span className="text-danger font-bold">{b.daysRemaining} días</span> ({b.remainingQuantity} unds)
                  </span>
                ))}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Barra de Filtros */}
      <div className="flex flex-col md:flex-row items-center gap-3 bg-surface-container-lowest p-4 rounded-3xl shadow-cloud-ambient border border-surface-container/30">
        <div className="relative flex-1 w-full">
          <span className="material-symbols-outlined absolute left-3.5 top-2.5 text-on-surface-variant text-[18px]">
            search
          </span>
          <input
            type="text"
            placeholder="Buscar por nombre, código de barras o SKU..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2 rounded-2xl bg-surface-container-low border border-surface-container text-xs text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/30"
          />
        </div>

        <select
          value={selectedCategory}
          onChange={(e) => setSelectedCategory(e.target.value)}
          className="px-4 py-2 rounded-2xl bg-surface-container-low border border-surface-container text-xs text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/30 w-full md:w-auto"
        >
          <option value="">Todas las Categorías ({categories.length})</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>

        {canManage && selectedCategory && (
          <button
            onClick={() => {
              const cat = categories.find((c) => c.id === selectedCategory);
              if (cat) openEditCategoryModal(cat);
            }}
            className="px-3 py-2 rounded-2xl bg-surface-container-low hover:bg-surface-container text-on-surface text-xs font-bold transition-all flex items-center gap-1 whitespace-nowrap"
            title="Editar categoría seleccionada"
          >
            <span className="material-symbols-outlined text-[16px]">edit</span>
            <span>Editar Cat.</span>
          </button>
        )}

        <button
          onClick={() => setShowOnlyAlerts(!showOnlyAlerts)}
          className={`px-4 py-2 rounded-2xl flex items-center gap-1.5 text-xs font-bold transition-all border whitespace-nowrap ${
            showOnlyAlerts
              ? 'bg-danger text-white border-danger shadow-sm'
              : 'bg-surface-container-low text-on-surface border-surface-container hover:bg-surface-container'
          }`}
        >
          <span className="material-symbols-outlined text-[16px]">notifications_active</span>
          <span>Solo Alertas</span>
        </button>
      </div>

      {/* Tabla de Productos */}
      <div className="bg-surface-container-lowest rounded-3xl shadow-cloud-ambient border border-surface-container/30 overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-xs font-bold text-on-surface-variant">
            Cargando catálogo de productos...
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="p-12 text-center text-xs text-on-surface-variant flex flex-col items-center gap-2">
            <span className="material-symbols-outlined text-4xl text-on-surface-variant/40">inventory_2</span>
            <span>No hay productos registrados en el inventario.</span>
            {canManage && (
              <span className="text-[11px] text-primary font-semibold">
                Haz clic en "Crear Producto" para agregar el primero.
              </span>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-surface-container-low/60 text-on-surface-variant uppercase text-[10px] font-bold border-b border-surface-container">
                <tr>
                  <th className="p-4">Producto / SKU</th>
                  <th className="p-4">Categoría</th>
                  <th className="p-4 text-right">Precio Costo</th>
                  <th className="p-4 text-right">Precio Venta</th>
                  <th className="p-4 text-center">IVA</th>
                  <th className="p-4 text-center">Stock Actual</th>
                  <th className="p-4 text-center">Estado</th>
                  {canManage && <th className="p-4 text-right">Acción</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-container">
                {filteredProducts.map((p) => (
                  <tr key={p.id} className="hover:bg-surface-container-low/30 transition-colors">
                    <td className="p-4">
                      <div className="flex flex-col">
                        <span className="font-bold text-on-surface text-sm">{p.name}</span>
                        <span className="text-[10px] text-on-surface-variant font-mono">
                          SKU: {p.sku} {p.barcode ? `• EAN: ${p.barcode}` : ''}
                        </span>
                      </div>
                    </td>
                    <td className="p-4">
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-surface-container text-on-surface text-[11px] font-medium">
                        <span className="material-symbols-outlined text-[15px] text-primary">
                          {p.category.icon && !/[\uD800-\uDFFF]/.test(p.category.icon) ? p.category.icon : 'category'}
                        </span>
                        <span>{p.category.name}</span>
                      </span>
                    </td>
                    <td className="p-4 text-right font-medium text-on-surface-variant">
                      ${p.costPrice.toLocaleString('es-CO')}
                    </td>
                    <td className="p-4 text-right font-bold text-on-surface">
                      ${p.salePrice.toLocaleString('es-CO')}
                    </td>
                    <td className="p-4 text-center font-semibold text-on-surface-variant">
                      {p.taxRate}%
                    </td>
                    <td className="p-4 text-center">
                      <span className="font-black text-sm text-on-surface">
                        {p.stock.current}
                      </span>{' '}
                      <span className="text-[10px] text-on-surface-variant">{p.unitOfMeasure}</span>
                    </td>
                    <td className="p-4 text-center">
                      <span
                        className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                          p.stock.status === 'NORMAL'
                            ? 'bg-success/10 text-success'
                            : p.stock.status === 'LOW'
                            ? 'bg-warning/10 text-warning'
                            : 'bg-danger/10 text-danger'
                        }`}
                      >
                        {p.stock.status === 'NORMAL' ? 'Disponible' : p.stock.status === 'LOW' ? 'Bajo Stock' : 'Agotado'}
                      </span>
                    </td>
                    {canManage && (
                      <td className="p-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => openEditProductModal(p)}
                            className="px-2.5 py-1.5 rounded-xl bg-surface-container-low hover:bg-surface-container text-on-surface text-[11px] font-bold transition-all flex items-center gap-1"
                            title="Editar producto"
                          >
                            <span className="material-symbols-outlined text-[14px]">edit</span>
                            <span>Editar</span>
                          </button>
                          <button
                            onClick={() => setAdjustModalProduct(p)}
                            className="px-2.5 py-1.5 rounded-xl bg-surface-container-low hover:bg-surface-container text-on-surface text-[11px] font-bold transition-all"
                          >
                            Ajustar
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal Crear / Editar Producto */}
      {isProductModalOpen && (
        <div className="fixed inset-0 z-50 bg-scrim/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-surface-container-lowest w-full max-w-2xl rounded-3xl p-6 shadow-cloud-ambient border border-surface-container/30 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-on-surface">
                {editingProduct ? 'Editar Producto' : 'Crear Nuevo Producto en Catálogo'}
              </h3>
              <button
                onClick={() => setIsProductModalOpen(false)}
                className="w-8 h-8 rounded-full bg-surface-container-low text-on-surface-variant hover:text-on-surface flex items-center justify-center"
              >
                <span className="material-symbols-outlined text-[18px]">close</span>
              </button>
            </div>

            {productError && (
              <div className="mb-4 p-3 rounded-2xl bg-danger/10 border border-danger/20 text-danger text-xs font-semibold">
                {productError}
              </div>
            )}

            <form onSubmit={handleCreateOrUpdateProduct} className="flex flex-col gap-4">
              <div>
                <label className="block text-xs font-bold text-on-surface-variant uppercase mb-1">
                  Categoría
                </label>
                {categories.length === 0 ? (
                  <div className="text-xs text-warning font-semibold p-2 bg-warning/10 rounded-xl">
                    Primero debes crear al menos una categoría en el botón "Nueva Categoría".
                  </div>
                ) : (
                  <select
                    value={pCategoryId}
                    onChange={(e) => setPCategoryId(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-2xl bg-surface-container-low border border-surface-container text-xs text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/30"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold text-on-surface-variant uppercase mb-1">
                  Nombre del Producto
                </label>
                <input
                  type="text"
                  required
                  placeholder="ej. Arroz Diana Tradicional 1kg"
                  value={pName}
                  onChange={(e) => setPName(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-2xl bg-surface-container-low border border-surface-container text-xs text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/30"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-on-surface-variant uppercase mb-1">
                    Código SKU
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="ABA-DIA-01"
                    value={pSku}
                    onChange={(e) => setPSku(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-2xl bg-surface-container-low border border-surface-container text-xs text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/30 uppercase"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-on-surface-variant uppercase mb-1">
                    Unidad de Medida
                  </label>
                  <select
                    value={pUnit}
                    onChange={(e) => setPUnit(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-2xl bg-surface-container-low border border-surface-container text-xs text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/30"
                  >
                    <option value="UNIDAD">Unidad</option>
                    <option value="KILOGRAMO">Kilogramo (kg)</option>
                    <option value="GRAMO">Gramo (g)</option>
                    <option value="LITRO">Litro (L)</option>
                    <option value="PAQUETE">Paquete</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-on-surface-variant uppercase mb-1">
                  Código de Barras (EAN-13 opcional)
                </label>
                <input
                  type="text"
                  placeholder="7702002005678"
                  value={pBarcode}
                  onChange={(e) => setPBarcode(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-2xl bg-surface-container-low border border-surface-container text-xs text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/30 font-mono"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-on-surface-variant uppercase mb-1">
                    Precio de Costo ($)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    required
                    placeholder="0"
                    value={pCostPrice}
                    onChange={(e) => setPCostPrice(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-2xl bg-surface-container-low border border-surface-container text-xs text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/30"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-on-surface-variant uppercase mb-1">
                    Precio de Venta ($)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    required
                    placeholder="0"
                    value={pSalePrice}
                    onChange={(e) => setPSalePrice(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-2xl bg-surface-container-low border border-surface-container text-xs text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/30 font-bold"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-on-surface-variant uppercase mb-1">
                    Tarifa IVA
                  </label>
                  <select
                    value={pTaxRate}
                    onChange={(e) => setPTaxRate(Number(e.target.value))}
                    className="w-full px-4 py-2.5 rounded-2xl bg-surface-container-low border border-surface-container text-xs text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/30"
                  >
                    <option value={0}>0% (Exento)</option>
                    <option value={5}>5% (Canasta familiar)</option>
                    <option value={19}>19% (General)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                {!editingProduct && (
                  <div>
                    <label className="block text-xs font-bold text-on-surface-variant uppercase mb-1">
                      Stock Inicial
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="any"
                      placeholder="0"
                      value={pInitialStock}
                      onChange={(e) => setPInitialStock(e.target.value)}
                      className="w-full px-4 py-2.5 rounded-2xl bg-surface-container-low border border-surface-container text-xs text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/30"
                    />
                  </div>
                )}

                <div>
                  <label className="block text-xs font-bold text-on-surface-variant uppercase mb-1">
                    Stock Mínimo Alerta
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    placeholder="5"
                    value={pMinStock}
                    onChange={(e) => setPMinStock(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-2xl bg-surface-container-low border border-surface-container text-xs text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/30"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-on-surface-variant uppercase mb-1">
                    Ubicación / Estante
                  </label>
                  <input
                    type="text"
                    placeholder="Pasillo A - Estante 2"
                    value={pLocationShelf}
                    onChange={(e) => setPLocationShelf(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-2xl bg-surface-container-low border border-surface-container text-xs text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/30"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 mt-4">
                <button
                  type="button"
                  onClick={() => setIsProductModalOpen(false)}
                  className="px-4 py-2 rounded-full text-xs font-bold text-on-surface-variant hover:bg-surface-container-low"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={productSubmitting || categories.length === 0}
                  className="px-5 py-2.5 rounded-full bg-primary-container text-on-primary text-xs font-bold shadow-cloud-hover hover:bg-primary transition-all disabled:opacity-50"
                >
                  {productSubmitting ? 'Guardando...' : editingProduct ? 'Guardar Cambios' : 'Crear Producto'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Crear Categoría */}
      {isCategoryModalOpen && (
        <div className="fixed inset-0 z-50 bg-scrim/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-surface-container-lowest w-full max-w-md rounded-3xl p-6 shadow-cloud-ambient border border-surface-container/30">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-on-surface">
                {editingCategory ? 'Editar Categoría' : 'Nueva Categoría de Catálogo'}
              </h3>
              <button
                onClick={() => setIsCategoryModalOpen(false)}
                className="w-8 h-8 rounded-full bg-surface-container-low text-on-surface-variant hover:text-on-surface flex items-center justify-center"
              >
                <span className="material-symbols-outlined text-[18px]">close</span>
              </button>
            </div>

            {categoryError && (
              <div className="mb-4 p-3 rounded-2xl bg-danger/10 border border-danger/20 text-danger text-xs font-semibold">
                {categoryError}
              </div>
            )}

            <form onSubmit={handleCreateOrUpdateCategory} className="flex flex-col gap-4">
              <div>
                <label className="block text-xs font-bold text-on-surface-variant uppercase mb-1">
                  Nombre de la Categoría
                </label>
                <input
                  type="text"
                  required
                  placeholder="ej. Lácteos & Huevos"
                  value={cName}
                  onChange={(e) => setCName(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-2xl bg-surface-container-low border border-surface-container text-xs text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/30"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-on-surface-variant uppercase mb-1">
                  Nombre del Icono Material Symbols
                </label>
                <input
                  type="text"
                  placeholder="ej. local_cafe, inventory, shopping_basket"
                  value={cIcon}
                  onChange={(e) => setCIcon(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-2xl bg-surface-container-low border border-surface-container text-xs text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/30"
                />
              </div>

              <div className="flex items-center justify-end gap-3 mt-4">
                <button
                  type="button"
                  onClick={() => setIsCategoryModalOpen(false)}
                  className="px-4 py-2 rounded-full text-xs font-bold text-on-surface-variant hover:bg-surface-container-low"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={categorySubmitting}
                  className="px-5 py-2.5 rounded-full bg-primary-container text-on-primary text-xs font-bold shadow-cloud-hover hover:bg-primary transition-all disabled:opacity-50"
                >
                  {categorySubmitting ? 'Guardando...' : editingCategory ? 'Guardar Cambios' : 'Crear Categoría'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal de Ajuste de Stock */}
      {adjustModalProduct && (
        <div className="fixed inset-0 z-50 bg-scrim/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-surface-container-lowest w-full max-w-md rounded-3xl p-6 shadow-cloud-ambient border border-surface-container/30">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-base font-bold text-on-surface">Ajuste Manual de Existencias</h3>
              <button
                onClick={() => setAdjustModalProduct(null)}
                className="w-8 h-8 rounded-full bg-surface-container-low text-on-surface-variant hover:text-on-surface flex items-center justify-center"
              >
                <span className="material-symbols-outlined text-[18px]">close</span>
              </button>
            </div>
            <p className="text-xs text-on-surface-variant">
              Producto: <strong>{adjustModalProduct.name}</strong> (Stock actual: {adjustModalProduct.stock.current})
            </p>

            {adjustError && (
              <div className="mt-3 p-3 rounded-2xl bg-danger/10 border border-danger/20 text-danger text-xs font-semibold">
                {adjustError}
              </div>
            )}

            <form onSubmit={handleAdjustSubmit} className="mt-4 flex flex-col gap-4">
              <div>
                <label className="block text-xs font-bold text-on-surface-variant uppercase mb-1.5">
                  Tipo de Ajuste
                </label>
                <select
                  value={adjustType}
                  onChange={(e: any) => setAdjustType(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-2xl bg-surface-container-low border border-surface-container text-xs text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/40"
                >
                  <option value="AJUSTE_CONTEO">Ajuste por Conteo Físico (+/-)</option>
                  <option value="AJUSTE_MERMA_VENCIMIENTO">Merma / Producto Vencido / Avería (-)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-on-surface-variant uppercase mb-1.5">
                  Cantidad a Ajustar (+ suma, - resta)
                </label>
                <input
                  type="number"
                  step="any"
                  required
                  value={adjustQty}
                  onChange={(e) => setAdjustQty(e.target.value)}
                  placeholder="ej. -2 o 5"
                  className="w-full px-4 py-2.5 rounded-2xl bg-surface-container-low border border-surface-container text-xs text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/40 font-bold"
                />
                <span className="text-[10px] text-on-surface-variant mt-1 block">
                  Nuevo stock proyectado:{' '}
                  <strong>{adjustModalProduct.stock.current + (Number(adjustQty) || 0)}</strong>
                </span>
              </div>

              <div>
                <label className="block text-xs font-bold text-on-surface-variant uppercase mb-1.5">
                  Motivo / Observación
                </label>
                <textarea
                  rows={2}
                  value={adjustNotes}
                  onChange={(e) => setAdjustNotes(e.target.value)}
                  placeholder="ej. Ajuste por conteo físico o empaque roto..."
                  className="w-full px-4 py-2.5 rounded-2xl bg-surface-container-low border border-surface-container text-xs text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/40"
                />
              </div>

              <div className="flex items-center justify-end gap-2 mt-2">
                <button
                  type="button"
                  onClick={() => setAdjustModalProduct(null)}
                  className="px-4 py-2 rounded-full text-xs font-bold text-on-surface-variant hover:bg-surface-container"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={adjustSubmitting || !adjustQty || Number(adjustQty) === 0}
                  className="px-5 py-2 rounded-full bg-primary-container text-on-primary text-xs font-bold shadow-cloud-hover hover:bg-primary transition-all disabled:opacity-40"
                >
                  {adjustSubmitting ? 'Guardando...' : 'Confirmar Ajuste'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
