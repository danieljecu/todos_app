import { Navigate, Route, Routes } from "react-router-dom";
import { Home } from "pages";

const emptyRoute = <></>;

const ProtectedRouter = () => {
  return (
    <Routes>
      <Route element={<Home />}>
        <Route path="/" element={emptyRoute} />
        <Route path="/project/:projectId" element={emptyRoute} />
        <Route path="/project/:projectId/list/:listId" element={emptyRoute} />
      </Route>
      <Route path="/login" element={<Navigate to="/" replace />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
};

export default ProtectedRouter;
