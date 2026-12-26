import { useEffect, useRef, useState } from "react";
import { deliveryAccessService } from "@/services/api/admin/deliveryAccessService";

export function useAdminDeliveryAccess() {
  const [account, setAccount] = useState(null);
  const [pendingAction, setPendingAction] = useState(null);
  const [feedback, setFeedback] = useState(null);
  const [isConfirmingShipper, setIsConfirmingShipper] = useState(false);
  const [pendingRefresh, setPendingRefresh] = useState(0);
  const activeRequest = useRef(null);
  const shipperRevokeTarget = account?.shipper_revoke_target;
  const canRevokeShipper = account?.role === "shipper" && account.status === 1
    && (shipperRevokeTarget === "pending_internal" || shipperRevokeTarget === "customer");

  useEffect(() => () => {
    // The request can finish after navigation, but its result belongs to the old page.
    activeRequest.current = null;
  }, []);

  async function runRequest(action, request, successMessage) {
    if (activeRequest.current) return;
    activeRequest.current = request;
    setPendingAction(action);
    setFeedback(null);
    if (action === "search") {
      setAccount(null);
      setIsConfirmingShipper(false);
    }

    try {
      const updatedAccount = await request();
      if (activeRequest.current !== request) return;
      setAccount(updatedAccount);
      setIsConfirmingShipper(false);
      if (action === "revoke" && updatedAccount.role === "pending_internal") {
        setPendingRefresh((count) => count + 1);
      }
      if (successMessage) setFeedback({ type: "success", message: successMessage });
    } catch (error) {
      if (activeRequest.current !== request) return;
      if (action === "search" && error.status === 404) {
        setFeedback({ type: "not-found" });
        return;
      }

      const isRevoking = action === "revoke";
      if (isRevoking && (error.status === 404 || error.payload?.code === "SHIPPER_REVOKE_CONFLICT")) {
        setAccount(null);
        setIsConfirmingShipper(false);
        setFeedback({ type: "search-error", message: "Tài khoản đã thay đổi hoặc không thể xác định nguồn cấp quyền. Vui lòng tra cứu lại." });
        return;
      }

      if (isRevoking && error.payload?.code === "SHIPPER_ACTIVE_ORDERS") {
        const count = error.payload.active_order_count;
        const message = Number.isInteger(count)
          ? `Còn ${count} đơn đang phụ trách chưa có kết quả. Hãy xử lý các đơn này trước khi thu hồi quyền.`
          : error.message;
        setFeedback({ type: "update-error", message });
        return;
      }

      setFeedback({ type: action === "search" ? "search-error" : "update-error", message: error.message || "Đã xảy ra lỗi. Vui lòng thử lại." });
    } finally {
      if (activeRequest.current === request) {
        activeRequest.current = null;
        setPendingAction(null);
      }
    }
  }

  function findAccount(email) {
    return runRequest("search", () => deliveryAccessService.find(email));
  }

  function saveStaffRoles(roles) {
    return runRequest(
      "update",
      () => deliveryAccessService.setStaffRoles(account.id, roles),
      "Đã lưu vai trò tác vụ.",
    );
  }

  function grantShipper() {
    return runRequest("update", () => deliveryAccessService.grantShipper(account.id), "Đã cấp vai trò Shipper.");
  }

  function revokeShipper(reason) {
    const trimmedReason = reason.trim();
    if (activeRequest.current || !canRevokeShipper || !isConfirmingShipper) return;
    if (!trimmedReason || trimmedReason.length > 500) {
      setFeedback({ type: "update-error", message: "Nhập lý do thu hồi từ 1 đến 500 ký tự." });
      return;
    }
    return runRequest(
      "revoke",
      () => deliveryAccessService.revokeShipper(account.id, trimmedReason),
      "Đã thu hồi quyền Shipper.",
    );
  }

  function openShipperConfirmation() {
    setIsConfirmingShipper(true);
  }

  function closeShipperConfirmation() {
    setFeedback(null);
    setIsConfirmingShipper(false);
  }

  return {
    account,
    feedback,
    isBusy: pendingAction !== null,
    isSearching: pendingAction === "search",
    isSaving: pendingAction === "update" || pendingAction === "revoke",
    isConfirmingShipper,
    canGrantShipper: account?.role === "customer" && account.status === 1,
    canRevokeShipper,
    pendingRefresh,
    findAccount,
    saveStaffRoles,
    grantShipper,
    revokeShipper,
    openShipperConfirmation,
    closeShipperConfirmation,
  };
}
