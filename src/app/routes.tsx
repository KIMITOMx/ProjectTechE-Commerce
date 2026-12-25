import { createBrowserRouter, Navigate } from "react-router";
import {
  AIChat, AIRecommend, CartPage, CheckoutPage, ComparePage, Guard, HelpPage,
  Home, NotFound, OrdersPage, PaymentPage, ProductDetail, RouteError,
  SellerChat, SellerDashboard, StorePage, WishlistPage,
} from "./pages";
import {
  CatalogPage, CategoriesPage, EnhancedAuth, ProfileHub, SellerOrderDetailPage,
  SellerOrdersPage, SellerProductsPage, SellerRegisterPage, SellerReviewsPage, SellerCustomerChatPage,
  SellerShopProfile, TrackingPage, TransportDashboardPage, TransportJobDetailPage,
  TransportJobsPage,
} from "./extended";
import { CustomerLayout, PortalLayout } from "./ui";

export const router = createBrowserRouter([
  {
    Component: CustomerLayout,
    errorElement: <RouteError />,
    children: [
      { path: "/", Component: Home },
      { path: "/products", Component: CatalogPage },
      { path: "/search", Component: CatalogPage },
      { path: "/categories", Component: CategoriesPage },
      { path: "/category/:slug", Component: CatalogPage },
      { path: "/product/:id", Component: ProductDetail },
      { path: "/compare/:id", Component: ComparePage },
      { path: "/store/:id", Component: StorePage },
      { path: "/cart", Component: CartPage },
      { path: "/checkout", Component: CheckoutPage },
      { path: "/payment/:orderId", Component: PaymentPage },
      { path: "/orders", Component: OrdersPage },
      { path: "/orders/:id", Component: TrackingPage },
      { path: "/orders/:id/tracking", Component: TrackingPage },
      { path: "/wishlist", Component: WishlistPage },
      { path: "/profile", element: <Navigate to="/profile/info" replace /> },
      { path: "/profile/:section", Component: ProfileHub },
      { path: "/ai-recommend", Component: AIRecommend },
      { path: "/ai-chat", Component: AIChat },
      { path: "/chat/:storeId", Component: SellerChat },
      { path: "/help", Component: HelpPage },
      { path: "*", Component: NotFound },
    ],
  },
  { path: "/login", element: <EnhancedAuth mode="login" />, errorElement: <RouteError /> },
  { path: "/register", element: <EnhancedAuth mode="register" />, errorElement: <RouteError /> },
  { path: "/forgot-password", element: <EnhancedAuth mode="forgot" />, errorElement: <RouteError /> },
  {
    path: "/seller",
    element: <Guard role="seller"><PortalLayout role="seller" /></Guard>,
    errorElement: <RouteError />,
    children: [
      { path: "dashboard", Component: SellerDashboard },
      { path: "products", Component: SellerProductsPage },
      { path: "orders", Component: SellerOrdersPage },
      { path: "orders/:id", Component: SellerOrderDetailPage },
      { path: "reviews", Component: SellerReviewsPage },
      { path: "chat", Component: SellerCustomerChatPage },
      { path: "profile", Component: SellerShopProfile },
      { path: "register", Component: SellerRegisterPage },
      { index: true, Component: SellerDashboard },
    ],
  },
  {
    path: "/transporter",
    element: <Guard role="transporter"><PortalLayout role="transporter" /></Guard>,
    errorElement: <RouteError />,
    children: [
      { path: "dashboard", Component: TransportDashboardPage },
      { path: "jobs", Component: TransportJobsPage },
      { path: "jobs/:id", Component: TransportJobDetailPage },
      { path: "orders", element: <Navigate to="/transporter/jobs" replace /> },
      { path: "orders/:id", Component: TransportJobDetailPage },
      { index: true, Component: TransportDashboardPage },
    ],
  },
]);
