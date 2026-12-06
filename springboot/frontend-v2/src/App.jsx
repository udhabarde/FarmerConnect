import { BrowserRouter, Route, Routes } from "react-router-dom";
import DashboardLayout from "./components/DashboardLayout";
import Layout from "./components/Layout";
import ProtectedRoute from "./components/ProtectedRoute";
import AdminDashboard from "./pages/AdminDashboard";
import Login from "./pages/AdminLogin";
import AdminRequestDetail from "./pages/AdminRequestDetail";
import Browse from "./pages/dashboard/Browse";
import Cart from "./pages/dashboard/Cart";
import ChangePassword from "./pages/dashboard/ChangePassword";
import OrderDetail from "./pages/dashboard/OrderDetail";
import Orders from "./pages/dashboard/Orders";
import Overview from "./pages/dashboard/Overview";
import ProductDetail from "./pages/dashboard/ProductDetail";
import ProductForm from "./pages/dashboard/ProductForm";
import Products from "./pages/dashboard/Products";
import Profile from "./pages/dashboard/Profile";
import Home from "./pages/Home";
import Register from "./pages/Register";
import RegistrationStatus from "./pages/RegistrationStatus";
import VerifyOtp from "./pages/VerifyOtp";
import "./App.css";

const ADMIN = ["ADMIN"];
const MEMBERS = ["FARMER", "USER", "DELIVERY"];
const FARMER = ["FARMER"];
const BUYER = ["USER"];
const ORDER_USERS = ["USER", "FARMER"];

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<Home />} />
          <Route path="/register" element={<Register />} />
          <Route path="/verify-otp" element={<VerifyOtp />} />
          <Route path="/registration-status" element={<RegistrationStatus />} />
          <Route path="/login" element={<Login />} />

          <Route
            path="/admin"
            element={
              <ProtectedRoute roles={ADMIN}>
                <AdminDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/request/:id"
            element={
              <ProtectedRoute roles={ADMIN}>
                <AdminRequestDetail />
              </ProtectedRoute>
            }
          />

          <Route
            path="/dashboard"
            element={
              <ProtectedRoute roles={MEMBERS}>
                <DashboardLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<Overview />} />
            <Route
              path="products"
              element={
                <ProtectedRoute roles={FARMER}>
                  <Products />
                </ProtectedRoute>
              }
            />
            <Route
              path="products/new"
              element={
                <ProtectedRoute roles={FARMER}>
                  <ProductForm />
                </ProtectedRoute>
              }
            />
            <Route
              path="products/:id/edit"
              element={
                <ProtectedRoute roles={FARMER}>
                  <ProductForm />
                </ProtectedRoute>
              }
            />
            <Route
              path="browse"
              element={
                <ProtectedRoute roles={BUYER}>
                  <Browse />
                </ProtectedRoute>
              }
            />
            <Route
              path="browse/:id"
              element={
                <ProtectedRoute roles={BUYER}>
                  <ProductDetail />
                </ProtectedRoute>
              }
            />
            <Route
              path="cart"
              element={
                <ProtectedRoute roles={BUYER}>
                  <Cart />
                </ProtectedRoute>
              }
            />
            <Route
              path="orders"
              element={
                <ProtectedRoute roles={ORDER_USERS}>
                  <Orders />
                </ProtectedRoute>
              }
            />
            <Route
              path="orders/:id"
              element={
                <ProtectedRoute roles={ORDER_USERS}>
                  <OrderDetail />
                </ProtectedRoute>
              }
            />
            <Route path="profile" element={<Profile />} />
            <Route path="password" element={<ChangePassword />} />
          </Route>
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;
