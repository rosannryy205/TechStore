export const ADMIN_TASKS = [
  { id: "orders", label: "Quản lý đơn hàng", path: "/admin/orders" },
  { id: "products", label: "Quản lý sản phẩm", path: "/admin/products" },
  { id: "categories", label: "Quản lý danh mục", path: "/admin/products/categories" },
  { id: "brands", label: "Quản lý thương hiệu", path: "/admin/products/brands" },
  { id: "variant_attributes", label: "Quản lý thuộc tính biến thể", path: "/admin/products/attributes" },
  { id: "inventory", label: "Quản lý tồn kho", path: "/admin/products/inventory" },
  { id: "banners", label: "Quản lý banner", path: "/admin/banners" },
  { id: "dashboard", label: "Xem bảng điều khiển", path: "/admin/dashboard" },
];

export function hasLegacyAdminAccess(user) {
  return user?.role === "admin" || (user?.role === "staff" && user.staff_access_mode === "legacy");
}

export function canAccessAdminPath(user, href) {
  const path = href.split("?")[0].replace(/\/+$/, "").toLowerCase();
  if (path === "/admin/customers/roles" || path === "/admin/comments") return user?.role === "admin";
  if (hasLegacyAdminAccess(user)) return true;
  if (user?.role !== "staff") return false;

  const task = path === "/admin/product/add-product"
    ? "products"
    : ADMIN_TASKS.find((item) => item.path === path)?.id;
  if (!task) return false;
  if (user.staff_access_mode === "m2") return task === "orders" && user.can_approve_orders === true;
  return user.staff_access_mode === "task_roles" &&
    Array.isArray(user.staff_task_roles) &&
    user.staff_task_roles.includes(task);
}

export function getAdminLanding(user) {
  if (hasLegacyAdminAccess(user)) return "/admin/dashboard";
  return ADMIN_TASKS.find(({ path }) => canAccessAdminPath(user, path))?.path ?? "/admin";
}
