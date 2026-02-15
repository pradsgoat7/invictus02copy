import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import Navbar from "./components/Navbar";
import Sidebar from "./components/Sidebar";
import Dashboard from "./pages/Dashboard";
import Inventory from "./pages/Inventory";
import UploadData from "./pages/UploadData";
import Analytics from "./pages/Analytics";
import LowStock from "./pages/LowStock";
import Login from "./pages/Login";
import { useAuth } from "./context/AuthContext";

const ProtectedLayout = () => {
  const location = useLocation();
  const titleMap = {
    "/": "Dashboard",
    "/inventory": "Inventory Operations",
    "/upload": "Upload Datasets",
    "/analytics": "Analytics",
    "/low-stock": "Low Stock"
  };

  return (
    <div className="min-h-screen bg-slate-100">
      <Navbar title={titleMap[location.pathname] || "PCB Inventory"} />
      <div className="mx-auto flex max-w-[1500px] flex-col lg:flex-row">
        <Sidebar />
        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/inventory" element={<Inventory />} />
            <Route path="/upload" element={<UploadData />} />
            <Route path="/analytics" element={<Analytics />} />
            <Route path="/low-stock" element={<LowStock />} />
          </Routes>
        </main>
      </div>
    </div>
  );
};

const App = () => {
  const { isAuthenticated } = useAuth();

  if (!isAuthenticated) {
    return (
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    );
  }

  return (
    <Routes>
      <Route path="/login" element={<Navigate to="/" replace />} />
      <Route path="/*" element={<ProtectedLayout />} />
    </Routes>
  );
};

export default App;
