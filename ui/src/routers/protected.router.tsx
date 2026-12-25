import { Navigate, Route, Routes } from "react-router-dom";
import { Home } from "pages";

const ProtectedRouter = () => {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/project/:projectId" element={<Home />} />
      <Route path="/project/:projectId/list/:listId" element={<Home />} />
      <Route path="/login" element={<Navigate to="/" replace />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
};

export default ProtectedRouter;
