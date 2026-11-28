import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { apiClient } from '../services/api';
import { Supplier, PurchaseItem } from '../types/operations';
import { Product } from '../types/catalog';

export const PurchasesView: React.FC = () => {
  const { token } = useAuth();
  const [purchases, setPurchases] = useState<PurchaseItem[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  // Modal Nueva Compra
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [selectedSupplierId, setSelectedSupplierId] = useState<string>('');
  const [invoiceNumber, setInvoiceNumber] = useState<string>('');
  const [selectedProductId, setSelectedProductId] = useState<string>('');
  const [itemQuantity, setItemQuantity] = useState<number>(1);
  const [itemUnitCost, setItemUnitCost] = useState<number>(0);
  const [itemBatchNumber, setItemBatchNumber] = useState<string>('');
  const [itemExpirationDate, setItemExpirationDate] = useState<string>('');
  const [purchaseItems, setPurchaseItems] = useState<Array<{
    productId: string;
    productName: string;
    quantity: number;
    unitCost: number;
    batchNumber?: string;
    expirationDate?: string;
  }>>([]);
  const [purchaseNotes, setPurchaseNotes] = useState<string>('');
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const loadData = async () => {
    if (!token) return;
    try {
      setLoading(true);
      const [purchasesData, suppliersData, prodsData] = await Promise.all([
        apiClient.get<PurchaseItem[]>('/operations/purchases', token),
        apiClient.get<Supplier[]>('/operations/suppliers', token),
        apiClient.get<Product[]>('/catalog/products', token),
      ]);
      setPurchases(purchasesData);
      setSuppliers(suppliersData);
      setProducts(prodsData);
      if (suppliersData.length > 0 && !selectedSupplierId) {
        setSelectedSupplierId(suppliersData[0].id);
      }
      if (prodsData.length > 0 && !selectedProductId) {
        setSelectedProductId(prodsData[0].id);
        setItemUnitCost(prodsData[0].costPrice);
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

  const handleProductSelectChange = (prodId: string) => {
    setSelectedProductId(prodId);
    const prod = products.find((p) => p.id === prodId);
    if (prod) {
      setItemUnitCost(prod.costPrice);
    }
  };

  const handleAddItem = () => {
    const prod = products.find((p) => p.id === selectedProductId);
    if (!prod || itemQuantity <= 0 || itemUnitCost < 0) return;

    setPurchaseItems((prev) => [
      ...prev,
      {
        productId: prod.id,
        productName: prod.name,
        quantity: Number(itemQuantity),
        unitCost: Number(itemUnitCost),
        batchNumber: itemBatchNumber || undefined,
        expirationDate: itemExpirationDate || undefined,
      },
    ]);

    setItemQuantity(1);
    setItemBatchNumber('');
    setItemExpirationDate('');
  };

  const handleRemoveItem = (index: number) => {
    setPurchaseItems((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmitPurchase = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || purchaseItems.length === 0 || !invoiceNumber) return;

    try {
      setSubmitting(true);
      setError(null);
      await apiClient.post(
        '/operations/purchases',
        {
          supplierId: selectedSupplierId,
          supplierInvoiceNumber: invoiceNumber,
          items: purchaseItems.map((item) => ({
            productId: item.productId,
            quantity: item.quantity,
            unitCost: item.unitCost,
            batchNumber: item.batchNumber,
            expirationDate: item.expirationDate,
          })),
          notes: purchaseNotes,
        },
        token,
      );

      setIsModalOpen(false);
      setPurchaseItems([]);
      setInvoiceNumber('');
      setPurchaseNotes('');
      await loadData();
    } catch (err: any) {
      setError(err.message || 'Error al registrar la factura de compra');
    } finally {
      setSubmitting(false);
    }
  };

  const totalNewPurchase = purchaseItems.reduce((acc, i) => acc + i.quantity * i.unitCost, 0);

  return (
    <div className="flex flex-col gap-6 max-w-7xl mx-auto">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold text-primary uppercase tracking-wider">
            Abastecimiento y Proveedores
          </span>
          <h1 className="text-3xl font-extrabold text-on-surface tracking-tight mt-1">
            Órdenes y Facturas de Compra
          </h1>
          <p className="text-xs text-on-surface-variant font-medium mt-0.5">
            Sede Chapinero • Entrada de mercancía, creación de lotes y costo promedio ponderado
          </p>
        </div>

        <button
          onClick={() => setIsModalOpen(true)}
          className="px-5 py-2.5 rounded-full bg-primary-container text-on-primary text-xs font-bold shadow-cloud-hover hover:bg-primary transition-all flex items-center gap-2"
        >
          <span className="material-symbols-outlined text-[18px]">add_shopping_cart</span>
          <span>Registrar Factura de Compra</span>
        </button>
      </div>

      {/* Historial de Compras */}
      <div className="bg-surface-container-lowest rounded-3xl shadow-cloud-ambient border border-surface-container/30 overflow-hidden">
        <div className="p-4 border-b border-surface-container flex items-center justify-between">
          <h3 className="text-xs font-bold text-on-surface uppercase">
            Facturas de Compra Recibidas ({purchases.length})
          </h3>
        </div>

        {loading ? (
          <div className="p-12 text-center text-xs font-bold text-on-surface-variant">
            Cargando compras registradas...
          </div>
        ) : purchases.length === 0 ? (
          <div className="p-12 text-center text-xs text-on-surface-variant">
            Aún no se han registrado compras a proveedores.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-surface-container-low border-b border-surface-container text-on-surface-variant uppercase font-bold text-[10px]">
                <tr>
                  <th className="py-3 px-4">Fecha</th>
                  <th className="py-3 px-4">Factura No.</th>
                  <th className="py-3 px-4">Proveedor</th>
                  <th className="py-3 px-4">Artículos</th>
                  <th className="py-3 px-4">Recibido Por</th>
                  <th className="py-3 px-4 text-right">Costo Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-container">
                {purchases.map((p) => (
                  <tr key={p.id} className="hover:bg-surface-container-low/40">
                    <td className="py-3.5 px-4 font-mono text-[11px]">
                      {new Date(p.receivedAt).toLocaleDateString('es-CO')}
                    </td>
                    <td className="py-3.5 px-4 font-extrabold text-on-surface">{p.invoiceNumber}</td>
                    <td className="py-3.5 px-4 font-semibold text-primary">{p.supplier}</td>
                    <td className="py-3.5 px-4 text-on-surface-variant">
                      {p.itemCount} productos (
                      {p.items.map((i) => `${i.product} x${i.quantity}`).join(', ')})
                    </td>
                    <td className="py-3.5 px-4 text-on-surface-variant">{p.receivedBy}</td>
                    <td className="py-3.5 px-4 text-right font-black text-on-surface">
                      ${p.totalCost.toLocaleString('es-CO', { minimumFractionDigits: 2 })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal: Registrar Factura de Compra */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-2xl bg-surface-container-lowest rounded-3xl shadow-cloud-ambient p-6 border border-surface-container/30 max-h-[90vh] overflow-y-auto">
            <h2 className="text-lg font-extrabold text-on-surface">Registrar Factura de Compra</h2>
            <p className="text-xs text-on-surface-variant mt-0.5">
              Ingresa los productos recibidos para actualizar el stock y recalcular el costo promedio ponderado.
            </p>

            {error && (
              <div className="mt-3 p-3 rounded-xl bg-danger/10 text-danger text-xs font-semibold">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmitPurchase} className="mt-4 flex flex-col gap-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-on-surface-variant uppercase mb-1">
                    Proveedor
                  </label>
                  <select
                    value={selectedSupplierId}
                    onChange={(e) => setSelectedSupplierId(e.target.value)}
                    className="w-full px-3 py-2 rounded-2xl bg-surface-container-low border border-surface-container text-xs text-on-surface font-semibold focus:outline-none"
                  >
                    {suppliers.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.company_name} (NIT: {s.nit_or_id})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-on-surface-variant uppercase mb-1">
                    No. Factura de Proveedor
                  </label>
                  <input
                    type="text"
                    required
                    value={invoiceNumber}
                    onChange={(e) => setInvoiceNumber(e.target.value)}
                    placeholder="ej. FAC-98234"
                    className="w-full px-3 py-2 rounded-2xl bg-surface-container-low border border-surface-container text-xs text-on-surface font-bold focus:outline-none"
                  />
                </div>
              </div>

              {/* Agregar Ítems a la Compra */}
              <div className="p-4 rounded-2xl bg-surface-container-low border border-surface-container flex flex-col gap-3">
                <span className="text-xs font-bold text-on-surface uppercase">Añadir Producto a la Factura</span>
                <div className="grid grid-cols-1 md:grid-cols-4 gap-2">
                  <div className="md:col-span-2">
                    <label className="block text-[10px] font-bold text-on-surface-variant uppercase mb-1">
                      Producto
                    </label>
                    <select
                      value={selectedProductId}
                      onChange={(e) => handleProductSelectChange(e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded-xl bg-surface-container border border-surface-container text-xs text-on-surface font-semibold"
                    >
                      {products.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-on-surface-variant uppercase mb-1">
                      Cantidad
                    </label>
                    <input
                      type="number"
                      min="1"
                      value={itemQuantity}
                      onChange={(e) => setItemQuantity(parseFloat(e.target.value) || 1)}
                      className="w-full px-2.5 py-1.5 rounded-xl bg-surface-container border border-surface-container text-xs text-on-surface font-bold"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-on-surface-variant uppercase mb-1">
                      Costo Unitario
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={itemUnitCost}
                      onChange={(e) => setItemUnitCost(parseFloat(e.target.value) || 0)}
                      className="w-full px-2.5 py-1.5 rounded-xl bg-surface-container border border-surface-container text-xs text-on-surface font-bold"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[10px] font-bold text-on-surface-variant uppercase mb-1">
                      Lote (Opcional)
                    </label>
                    <input
                      type="text"
                      value={itemBatchNumber}
                      onChange={(e) => setItemBatchNumber(e.target.value)}
                      placeholder="ej. LOT-2026-X"
                      className="w-full px-2.5 py-1.5 rounded-xl bg-surface-container border border-surface-container text-xs text-on-surface"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-on-surface-variant uppercase mb-1">
                      Fecha Vencimiento (Opcional)
                    </label>
                    <input
                      type="date"
                      value={itemExpirationDate}
                      onChange={(e) => setItemExpirationDate(e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded-xl bg-surface-container border border-surface-container text-xs text-on-surface"
                    />
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleAddItem}
                  className="mt-1 py-2 px-4 rounded-xl bg-primary text-on-primary text-xs font-bold flex items-center justify-center gap-1.5 self-end"
                >
                  <span className="material-symbols-outlined text-[16px]">add</span>
                  <span>Añadir a la Lista</span>
                </button>
              </div>

              {/* Lista de Ítems Agregados */}
              {purchaseItems.length > 0 && (
                <div className="divide-y divide-surface-container border border-surface-container rounded-2xl p-3">
                  {purchaseItems.map((item, index) => (
                    <div key={index} className="py-2 flex items-center justify-between text-xs">
                      <div>
                        <span className="font-extrabold text-on-surface">{item.productName}</span>
                        <div className="text-[10px] text-on-surface-variant">
                          {item.quantity} unds x ${item.unitCost.toLocaleString('es-CO')}
                          {item.batchNumber && ` • Lote: ${item.batchNumber}`}
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="font-black text-on-surface">
                          ${(item.quantity * item.unitCost).toLocaleString('es-CO')}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleRemoveItem(index)}
                          className="text-danger hover:opacity-80 flex items-center justify-center p-1 rounded-full hover:bg-danger/10 transition-colors"
                          title="Eliminar ítem"
                        >
                          <span className="material-symbols-outlined text-[16px]">delete</span>
                        </button>
                      </div>
                    </div>
                  ))}
                  <div className="pt-2 flex justify-between text-xs font-black">
                    <span>TOTAL FACTURA COMPRA:</span>
                    <span className="text-primary">${totalNewPurchase.toLocaleString('es-CO')}</span>
                  </div>
                </div>
              )}

              <div className="flex items-center justify-end gap-2 mt-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-full text-xs font-bold text-on-surface-variant hover:bg-surface-container"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={submitting || purchaseItems.length === 0 || !invoiceNumber}
                  className="px-6 py-2.5 rounded-full bg-primary-container text-on-primary text-xs font-bold shadow-cloud-hover hover:bg-primary transition-all disabled:opacity-40"
                >
                  {submitting ? 'Procesando Entrada...' : 'Confirmar e Ingresar a Inventario'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
