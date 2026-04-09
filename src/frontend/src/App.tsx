import {
  Navigate,
  Outlet,
  RouterProvider,
  createRootRoute,
  createRoute,
  createRouter,
} from "@tanstack/react-router";
import { Layout } from "./components/Layout";
import { ProtectedRoute } from "./components/ProtectedRoute";
import { Toaster } from "./components/ui/sonner";
import { AuthProvider, useAuthContext } from "./context/AuthContext";
import { DashboardPage } from "./pages/DashboardPage";
import { ProfileEditPage } from "./pages/ProfileEditPage";
import { ProfileSetupPage } from "./pages/ProfileSetupPage";
import { SignInPage } from "./pages/SignInPage";
import { AdminOrderSummaryPage } from "./pages/admin/AdminOrderSummaryPage";
import { AdminOrdersPage } from "./pages/admin/AdminOrdersPage";
import { ImportDataPage } from "./pages/admin/ImportDataPage";
import { MessagesPage } from "./pages/admin/MessagesPage";
import { ProductsPage } from "./pages/admin/ProductsPage";
import { SuppliersPage } from "./pages/admin/SuppliersPage";
import { CatalogPage } from "./pages/user/CatalogPage";
import { ConfirmationDetailPage } from "./pages/user/ConfirmationDetailPage";
import { ConfirmationsPage } from "./pages/user/ConfirmationsPage";
import { InboxPage } from "./pages/user/InboxPage";
import { MyOrderSharePage } from "./pages/user/MyOrderSharePage";
import { OrderCatalogPage } from "./pages/user/OrderCatalogPage";
import { OrderDetailPage } from "./pages/user/OrderDetailPage";
import { UserOrdersPage } from "./pages/user/UserOrdersPage";

// ─── Root layout + auth-gate for profile setup ───────────────────────────────
function AppRoot() {
  return (
    <AuthProvider>
      <Layout>
        <Outlet />
      </Layout>
      <Toaster richColors position="top-right" />
    </AuthProvider>
  );
}

// ─── Dashboard wrapper — redirect new users to profile setup ─────────────────
function DashboardGuard() {
  const { isNewUser } = useAuthContext();
  if (isNewUser) return <Navigate to="/profile/setup" />;
  return (
    <ProtectedRoute>
      <DashboardPage />
    </ProtectedRoute>
  );
}

// ─── Router ──────────────────────────────────────────────────────────────────
const rootRoute = createRootRoute({ component: AppRoot });

const indexRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/",
  component: DashboardGuard,
});

const signinRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/signin",
  component: SignInPage,
});

const profileSetupRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/profile/setup",
  component: () => (
    <ProtectedRoute>
      <ProfileSetupPage />
    </ProtectedRoute>
  ),
});

const profileEditRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/profile/edit",
  component: () => (
    <ProtectedRoute>
      <ProfileEditPage />
    </ProtectedRoute>
  ),
});

const inboxRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/inbox",
  component: () => (
    <ProtectedRoute>
      <InboxPage />
    </ProtectedRoute>
  ),
});

const suppliersRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/admin/suppliers",
  component: () => (
    <ProtectedRoute adminOnly>
      <SuppliersPage />
    </ProtectedRoute>
  ),
});

const productsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/admin/products",
  component: () => (
    <ProtectedRoute adminOnly>
      <ProductsPage />
    </ProtectedRoute>
  ),
});

const adminOrdersRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/admin/orders",
  component: () => (
    <ProtectedRoute adminOnly>
      <AdminOrdersPage />
    </ProtectedRoute>
  ),
});

const adminOrderSummaryRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/admin/orders/$orderId/summary",
  component: () => (
    <ProtectedRoute adminOnly>
      <AdminOrderSummaryPage />
    </ProtectedRoute>
  ),
});

const messagesRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/admin/messages",
  component: () => (
    <ProtectedRoute adminOnly>
      <MessagesPage />
    </ProtectedRoute>
  ),
});

const importDataRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/admin/import",
  component: () => (
    <ProtectedRoute adminOnly>
      <ImportDataPage />
    </ProtectedRoute>
  ),
});

const catalogRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/catalog",
  component: () => (
    <ProtectedRoute>
      <CatalogPage />
    </ProtectedRoute>
  ),
});

const userOrdersRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/orders",
  component: () => (
    <ProtectedRoute>
      <UserOrdersPage />
    </ProtectedRoute>
  ),
});

const orderDetailRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/orders/$orderId",
  component: () => (
    <ProtectedRoute>
      <OrderDetailPage />
    </ProtectedRoute>
  ),
});

const orderCatalogRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/orders/$orderId/catalog",
  component: () => (
    <ProtectedRoute>
      <OrderCatalogPage />
    </ProtectedRoute>
  ),
});

const orderShareRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/orders/$orderId/share",
  component: () => (
    <ProtectedRoute>
      <MyOrderSharePage />
    </ProtectedRoute>
  ),
});

const confirmationsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/confirmations",
  component: () => (
    <ProtectedRoute>
      <ConfirmationsPage />
    </ProtectedRoute>
  ),
});

const confirmationDetailRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/confirmations/$confirmationId",
  component: () => (
    <ProtectedRoute>
      <ConfirmationDetailPage />
    </ProtectedRoute>
  ),
});

// Legacy route redirects (old paths → new paths)
const legacySuppliersRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/suppliers",
  component: () => <Navigate to="/admin/suppliers" />,
});

const legacyProductsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/products",
  component: () => <Navigate to="/admin/products" />,
});

const legacyOrdersRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/orders-admin",
  component: () => <Navigate to="/admin/orders" />,
});

const legacyMessagesRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/messages",
  component: () => <Navigate to="/admin/messages" />,
});

const routeTree = rootRoute.addChildren([
  indexRoute,
  signinRoute,
  profileSetupRoute,
  profileEditRoute,
  inboxRoute,
  suppliersRoute,
  productsRoute,
  adminOrdersRoute,
  adminOrderSummaryRoute,
  messagesRoute,
  importDataRoute,
  catalogRoute,
  userOrdersRoute,
  orderDetailRoute,
  orderCatalogRoute,
  orderShareRoute,
  confirmationsRoute,
  confirmationDetailRoute,
  legacySuppliersRoute,
  legacyProductsRoute,
  legacyOrdersRoute,
  legacyMessagesRoute,
]);

const router = createRouter({ routeTree });

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}

export default function App() {
  return <RouterProvider router={router} />;
}
