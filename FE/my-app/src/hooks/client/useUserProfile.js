import { useState, useEffect, useCallback, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { useCustomerAuth } from "@/contexts/authContext";
import { orderService } from "@/services/api/client/orderService";
import { userService } from "@/services/api/client/userService";

export function useUserProfile() {
  const [activeTab, setActiveTab] = useState("dashboard");
  const navigate = useNavigate();
  const {
    user,
    isAuthenticated,
    loading: authLoading,
    logout,
    refreshMe,
  } = useCustomerAuth();

  const [orders, setOrders] = useState([]);
  const [loadingOrders, setLoadingOrders] = useState(true);
  const [ordersError, setOrdersError] = useState(null);

  const [cancellingId, setCancellingId] = useState(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [pendingCancelId, setPendingCancelId] = useState(null);
  const cancelRequests = useRef(new Map());
  const cancelBusy = useRef(false);

  const [formName, setFormName] = useState(user?.name || "");
  const [formPhone, setFormPhone] = useState(user?.phone || "");
  const [formAddress, setFormAddress] = useState(user?.address || "");
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState(null);

  useEffect(() => {
    if (saveMessage?.type !== "success") return;
    const timer = setTimeout(() => setSaveMessage(null), 4000);
    return () => clearTimeout(timer);
  }, [saveMessage]);

  // Sync form state when user changes without cascading renders
  const [prevUser, setPrevUser] = useState(user);
  if (prevUser !== user) {
    setPrevUser(user);
    setFormName(user?.name || "");
    setFormPhone(user?.phone || "");
    setFormAddress(user?.address || "");
  }

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      navigate("/");
    }
  }, [authLoading, isAuthenticated, navigate]);

  const fetchOrders = useCallback(async () => {
    if (authLoading || !isAuthenticated) return;
    try {
      setLoadingOrders(true);
      setOrdersError(null);
      const data = await orderService.getUserOrders();
      setOrders(data || []);
    } catch (e) {
      setOrdersError(e?.message || "Failed to load orders.");
      setOrders([]);
    } finally {
      setLoadingOrders(false);
    }
  }, [authLoading, isAuthenticated]);

  useEffect(() => {
    let ignore = false;
    if (authLoading || !isAuthenticated) return;

    orderService
      .getUserOrders()
      .then((data) => {
        if (!ignore) setOrders(data || []);
      })
      .catch((e) => {
        if (!ignore) setOrdersError(e?.message || "Failed to load orders.");
      })
      .finally(() => {
        if (!ignore) setLoadingOrders(false);
      });

    return () => {
      ignore = true;
    };
  }, [authLoading, isAuthenticated]);

  const handleTabChange = (nextTab) => {
    setActiveTab(nextTab);
    if (nextTab === "orders" || nextTab === "dashboard") {
      fetchOrders();
    }
  };

  const handleCancelOrder = useCallback((orderId) => {
    setPendingCancelId(orderId);
    setConfirmOpen(true);
  }, []);

  const executeCancelOrder = useCallback(async () => {
    if (!pendingCancelId || cancelBusy.current) return;
    cancelBusy.current = true;
    try {
      setCancellingId(pendingCancelId);
      setConfirmOpen(false);
      setOrdersError(null);
      if (!cancelRequests.current.has(pendingCancelId)) cancelRequests.current.set(pendingCancelId, crypto.randomUUID());
      await orderService.cancelOrder(pendingCancelId, cancelRequests.current.get(pendingCancelId));
      cancelRequests.current.delete(pendingCancelId);
      await fetchOrders();
    } catch (e) {
      // Đơn có thể vừa được nhân viên duyệt: tải lại dữ liệu trước khi giữ thông báo lỗi.
      if (e?.status === 409) await fetchOrders();
      setOrdersError(e?.message || "Failed to cancel order.");
      // Giữ mã khi mất kết nối để retry không hủy/hoàn kho/gửi email lần nữa.
      if ((e?.status && e.status < 500) || e?.payload?.code === "CANCELLATION_FAILED") cancelRequests.current.delete(pendingCancelId);
    } finally {
      setCancellingId(null);
      cancelBusy.current = false;
      setPendingCancelId(null);
    }
  }, [pendingCancelId, fetchOrders]);

  const closeConfirmDialog = useCallback(() => {
    setConfirmOpen(false);
    setPendingCancelId(null);
  }, []);

  const handleSaveProfile = useCallback(
    async (e) => {
      e.preventDefault();
      setSaveMessage(null);
      try {
        setSaving(true);
        await userService.updateProfile({
          name: formName,
          phone: formPhone,
          address: formAddress,
        });
        const refreshedUser = await refreshMe({ background: true });
        if (refreshedUser) {
          setSaveMessage({ type: "success", text: "Profile updated successfully." });
        } else {
          setSaveMessage({
            type: "error",
            text: "Profile saved, but account details could not refresh. Reload the page to see the latest information.",
          });
        }
      } catch (e) {
        setSaveMessage({
          type: "error",
          text: e?.message || "Failed to update profile.",
        });
      } finally {
        setSaving(false);
      }
    },
    [formName, formPhone, formAddress, refreshMe]
  );

  const handleLogout = async () => {
    await logout();
    navigate("/");
  };

  return {
    user,
    authLoading,
    activeTab,
    handleTabChange,
    orders,
    loadingOrders,
    ordersError,
    cancellingId,
    confirmOpen,
    handleCancelOrder,
    executeCancelOrder,
    closeConfirmDialog,
    formName,
    setFormName,
    formPhone,
    setFormPhone,
    formAddress,
    setFormAddress,
    saving,
    saveMessage,
    handleSaveProfile,
    handleLogout,
  };
}
