import { BrowserRouter, Route, Routes } from "react-router";
import AppLayout from "./components/AppLayout";
import HomeRedirect from "./components/HomeRedirect";
import LibrarianRoute from "./components/LibrarianRoute";
import MemberRoute from "./components/MemberRoute";
import ProtectedRoute from "./components/ProtectedRoute";
import BookDetailPage from "./pages/BookDetailPage";
import BookFormPage from "./pages/BookFormPage";
import BooksPage from "./pages/BooksPage";
import DashboardPage from "./pages/DashboardPage";
import LoginPage from "./pages/LoginPage";
import MyBorrowingsPage from "./pages/MyBorrowingsPage";

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route element={<ProtectedRoute />}>
        <Route path="/" element={<HomeRedirect />} />
        <Route element={<AppLayout />}>
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/books" element={<BooksPage />} />
          <Route path="/books/:id" element={<BookDetailPage />} />
          <Route element={<LibrarianRoute />}>
            <Route path="/books/new" element={<BookFormPage mode="create" />} />
            <Route
              path="/books/:id/edit"
              element={<BookFormPage mode="edit" />}
            />
          </Route>
          <Route element={<MemberRoute />}>
            <Route path="/my-borrowings" element={<MyBorrowingsPage />} />
          </Route>
        </Route>
      </Route>
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AppRoutes />
    </BrowserRouter>
  );
}
