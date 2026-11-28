import { createContext, useContext, useEffect, useMemo, useState } from 'react';

const CART_STORAGE_KEY = 'kova_demo_cart_v1';
const FREE_SHIPPING_THRESHOLD = 10000;
const STANDARD_SHIPPING_FEE = 250;

const CartContext = createContext(null);

function loadInitialCart() {
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function CartProvider({ children }) {
  const [items, setItems] = useState(loadInitialCart);

  useEffect(() => {
    localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
  }, [items]);

  function makeKey(productId, size, color) {
    return `${productId}::${size}::${color}`;
  }

  function getVariantQtyInCart(productId, size) {
    return items
      .filter((entry) => entry.productId === productId && entry.size === size)
      .reduce((sum, entry) => sum + entry.quantity, 0);
  }

  function addItem(product, size, color, quantity = 1) {
    const maxStock = Number(product.stockBySize?.[size] ?? 0);
    if (maxStock <= 0) {
      return { added: false, quantityAdded: 0, reason: 'Out of stock in this size.' };
    }

    const totalForSize = getVariantQtyInCart(product.id, size);
    const remainingAllowed = Math.max(0, maxStock - totalForSize);
    if (remainingAllowed <= 0) {
      return {
        added: false,
        quantityAdded: 0,
        reason: `Maximum available stock (${maxStock}) for size ${size} is already in your bag.`,
      };
    }

    const quantityAdded = Math.min(remainingAllowed, quantity);
    const unitPrice = product.salePrice ?? product.price;
    const key = makeKey(product.id, size, color);

    setItems((prev) => {
      const existing = prev.find((entry) => entry.key === key);
      if (existing) {
        return prev.map((entry) =>
          entry.key === key
            ? {
                ...entry,
                quantity: existing.quantity + quantityAdded,
                maxStock,
                unitPrice,
                name: product.name,
                slug: product.slug,
                image: product.images?.[0] || entry.image,
              }
            : entry
        );
      }

      return [
        ...prev,
        {
          key,
          productId: product.id,
          slug: product.slug,
          name: product.name,
          size,
          color,
          unitPrice,
          quantity: quantityAdded,
          maxStock,
          image: product.images?.[0] || '',
        },
      ];
    });

    return {
      added: true,
      quantityAdded,
      clamped: quantityAdded < quantity,
    };
  }

  function updateQuantity(key, nextQty) {
    setItems((prev) =>
      prev
        .map((item) => {
          if (item.key !== key) return item;
          const clamped = Math.max(0, Math.min(item.maxStock || 50, nextQty));
          return { ...item, quantity: clamped };
        })
        .filter((item) => item.quantity > 0)
    );
  }

  function syncWithCatalog(products) {
    const productMap = new Map(products.map((p) => [p.id, p]));
    setItems((prev) =>
      prev.map((item) => {
        const latest = productMap.get(item.productId);
        if (!latest) return { ...item, unavailable: true, maxStock: 0 };
        const latestStock = Number(latest.stockBySize?.[item.size] ?? 0);
        return {
          ...item,
          unavailable: false,
          name: latest.name,
          slug: latest.slug,
          unitPrice: latest.salePrice ?? latest.price,
          maxStock: latestStock,
          image: latest.images?.[0] || item.image,
        };
      })
    );
  }

  function removeItem(key) {
    setItems((prev) => prev.filter((item) => item.key !== key));
  }

  function clearCart() {
    setItems([]);
  }

  const summary = useMemo(() => {
    const itemCount = items.reduce((sum, item) => sum + item.quantity, 0);
    const subtotal = items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
    const shippingFee =
      items.length === 0 ? 0 : subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : STANDARD_SHIPPING_FEE;
    const total = subtotal + shippingFee;
    return { itemCount, subtotal, shippingFee, total };
  }, [items]);

  return (
    <CartContext.Provider
      value={{
        items,
        ...summary,
        getVariantQtyInCart,
        addItem,
        updateQuantity,
        syncWithCatalog,
        removeItem,
        clearCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used inside CartProvider');
  return ctx;
}
