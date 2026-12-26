import React from 'react'
import { createRoot } from 'react-dom/client'
import { createBrowserRouter, RouterProvider } from 'react-router'
import Layout from './components/Layout.jsx'
import ErrorPage from './components/ErrorPage.jsx'
import Home from './pages/Home.jsx'
import { isPreview, startPreview } from './lib/preview.js'
import '@fontsource-variable/anek-latin/index.css'
import '@fontsource/marcellus/index.css'
import '@fontsource/unbounded/latin-800.css'
import './styles.css'

// A page opened fresh starts at the top. Reload and Back keep their place.
if (performance.getEntriesByType('navigation')[0]?.type === 'navigate') {
  try {
    sessionStorage.removeItem('react-router-scroll-positions')
  } catch {
    // Storage is blocked; nothing was remembered.
  }
}

// Pages other than Home are downloaded only when they are opened.
const page = (load) => async () => ({ Component: (await load()).default })

const router = createBrowserRouter([
  {
    element: <Layout />,
    errorElement: <ErrorPage />,
    HydrateFallback: () => null,
    children: [
      { index: true, element: <Home /> },
      { path: 'shop', lazy: page(() => import('./pages/Shop.jsx')) },
      { path: 'shop/:category', lazy: page(() => import('./pages/Category.jsx')) },
      { path: 'product/:slug', lazy: page(() => import('./pages/Product.jsx')) },
      { path: 'wishlist', lazy: page(() => import('./pages/Wishlist.jsx')) },
      { path: 'checkout', lazy: page(() => import('./pages/Checkout.jsx')) },
      { path: 'login', lazy: page(() => import('./pages/Login.jsx')) },
      { path: 'account', lazy: page(() => import('./pages/Account.jsx')) },
      { path: 'track', lazy: page(() => import('./pages/Track.jsx')) },
      { path: 'order/:number', lazy: page(() => import('./pages/Order.jsx')) },
      { path: 'about', lazy: page(() => import('./pages/AboutPage.jsx')) },
      { path: 'policies/:page', lazy: page(() => import('./pages/Policy.jsx')) },
      { path: 'contact', lazy: page(() => import('./pages/ContactPage.jsx')) },
      { path: '*', lazy: page(() => import('./pages/NotFound.jsx')) },
    ],
  },
  {
    path: 'admin',
    lazy: page(() => import('./admin/AdminLayout.jsx')),
    errorElement: <ErrorPage />,
    HydrateFallback: () => null,
    children: [
      { index: true, lazy: page(() => import('./admin/OrdersPage.jsx')) },
      { path: 'orders/:number', lazy: page(() => import('./admin/OrderPage.jsx')) },
      { path: 'products', lazy: page(() => import('./admin/ProductsPage.jsx')) },
      { path: 'products/:id', lazy: page(() => import('./admin/ProductPage.jsx')) },
      { path: 'website', lazy: page(() => import('./admin/WebsitePage.jsx')) },
      { path: 'settings', lazy: page(() => import('./admin/SettingsPage.jsx')) },
    ],
  },
])

if (isPreview) startPreview()

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <RouterProvider router={router} />
  </React.StrictMode>,
)
