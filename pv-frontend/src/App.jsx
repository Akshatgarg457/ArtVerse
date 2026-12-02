import { BrowserRouter } from 'react-router-dom';
import MainLayout from './components/layout/MainLayout';
import AppRoutes from './routes/AppRoutes';
import AuthProvider from './context/AuthProvider';
import CartProvider from './context/CartProvider';
import ThemeProvider from './context/ThemeProvider';
import StartupAnimation from './components/common/StartupAnimation';

function App() {
  return (
    <BrowserRouter>
      <ThemeProvider>
        <StartupAnimation />
        <AuthProvider>
          <CartProvider>
            <MainLayout>
              <AppRoutes />
            </MainLayout>
          </CartProvider>
        </AuthProvider>
      </ThemeProvider>
    </BrowserRouter>
  );
}

export default App;
