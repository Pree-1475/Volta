import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import {
  addCartItem,
  cartItemCount,
  removeCartItem,
  updateCartItemQuantity,
} from '../lib/cartHelpers.js'
import { loadCart, saveCart } from '../lib/cartStorage.js'

const EnquiryCartContext = createContext(null)

export function EnquiryCartProvider({ children }) {
  const [items, setItems] = useState(loadCart)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const loaded = useRef(false)

  // Persist on every change after the first render; restoring the basket is not a change.
  useEffect(() => {
    if (!loaded.current) {
      loaded.current = true
      return
    }
    saveCart(items)
  }, [items])

  const addItem = useCallback((product, config = {}) => {
    setItems((current) => addCartItem(current, product, config))
  }, [])
  const removeItem = useCallback((itemId) => {
    setItems((current) => removeCartItem(current, itemId))
  }, [])
  const updateQuantity = useCallback((itemId, quantity) => {
    setItems((current) => updateCartItemQuantity(current, itemId, quantity))
  }, [])
  const clearCart = useCallback(() => setItems([]), [])
  const openDrawer = useCallback(() => setDrawerOpen(true), [])
  const closeDrawer = useCallback(() => setDrawerOpen(false), [])

  const value = useMemo(() => {
    const itemCount = cartItemCount(items)
    return {
      items,
      itemCount,
      addItem,
      removeItem,
      updateQuantity,
      clearCart,
      getItemCount: () => itemCount,
      getCartItems: () => items,
      drawerOpen,
      openDrawer,
      closeDrawer,
    }
  }, [items, addItem, removeItem, updateQuantity, clearCart, drawerOpen, openDrawer, closeDrawer])

  return <EnquiryCartContext.Provider value={value}>{children}</EnquiryCartContext.Provider>
}

export function useEnquiryCart() {
  const context = useContext(EnquiryCartContext)
  if (!context) throw new Error('useEnquiryCart must be used inside EnquiryCartProvider')
  return context
}
