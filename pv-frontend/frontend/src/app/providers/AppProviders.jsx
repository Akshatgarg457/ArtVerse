/**
 * AppProviders — wraps the entire app with all React context providers.
 *
 * Order matters:
 *   ThemeProvider (no deps)
 *   ToastProvider (no deps)
 *   AuthProvider (needs Router, provided by App.jsx > BrowserRouter)
 *   CartProvider (needs AuthProvider)
 */
import ThemeProvider from '../../context/ThemeProvider.jsx'
import ToastProvider from '../../context/ToastProvider.jsx'
import AuthProvider  from '../../context/AuthProvider.jsx'
import CartProvider  from '../../context/CartProvider.jsx'

export default function AppProviders({ children }) {
  return (
    <ThemeProvider>
      <ToastProvider>
        <AuthProvider>
          <CartProvider>
            {children}
          </CartProvider>
        </AuthProvider>
      </ToastProvider>
    </ThemeProvider>
  )
}
