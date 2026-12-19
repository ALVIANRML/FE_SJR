import { Route, Routes } from "react-router-dom";
import Login from "./Page/Login";
import MainLayout from "./Layout/MainLayout";
import DashboardUtama from "./Page/Dashboard/DasboardUtama";
import Stok from "./Page/Dashboard/Stok";
import Tebusan from "./Page/Dashboard/Tebusan/Tebusan";
import BuatTebusan from "./Page/Dashboard/Tebusan/BuatTebusan";
import ProtectedRoute from "./assets/Component/ProtectedRoute";
import PreviewTebusan from "./Page/Dashboard/Tebusan/PreviewTebusan";
import TampilanTebusan from "./Page/Dashboard/Tebusan/TampilanTebusan";

function App() {
  return (
    <Routes>
      <Route path="/" element={<Login />} />

      <Route element={<ProtectedRoute />}>
        <Route element={<MainLayout />}>
          <Route path="/dashboard" element={<DashboardUtama />} />
          <Route path="/stok" element={<Stok />} />
          <Route path="/tebusan" element={<Tebusan />} />
          <Route path="/tebusan/buat-tebusan" element={<BuatTebusan />} />
          <Route path="/tebusan/revisi-tebusan/:id" element={<BuatTebusan />} />
          <Route path="/tebusan/preview-tebusan/:id" element={<PreviewTebusan />} />
          <Route path="/tebusan/tampilan-tebusan/:id" element={<TampilanTebusan />} />
        </Route>
      </Route>
    </Routes>
  );
}
export default App;
