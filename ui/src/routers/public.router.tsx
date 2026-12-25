import { Navigate, Route, Routes } from "react-router-dom";
import { Login } from "../pages";

const PublicRouter = () => (
  <Routes>
    <Route path="/login" element={<Login />} />
    <Route path="/" element={<Login />} />
    <Route path="*" element={<Navigate to="/" replace />} />
  </Routes>
);

export default PublicRouter;
