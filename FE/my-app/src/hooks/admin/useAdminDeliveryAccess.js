import { useEffect, useRef, useState } from "react";
import { deliveryAccessService } from "@/services/api/admin/deliveryAccessService";

export function useAdminDeliveryAccess() {
  const [account, setAccount] = useState(null);
  const [pendingAction, setPendingAction] = useState(null);
  const [feedback, setFeedback] = useState(null);
  const [isConfirmingShipper, setIsConfirmingShipper] = useState(false);
  const activeRequest = useRef(null);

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
      if (successMessage) setFeedback({ type: "success", message: successMessage });
    } catch (error) {
      if (activeRequest.current !== request) return;
      if (action === "search" && error.status === 404) {
        setFeedback({ type: "not-found" });
      } else {
        setFeedback({ type: `${action}-error`, message: error.message || "Đã xảy ra lỗi. Vui lòng thử lại." });
      }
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

  function toggleApproval() {
    const shouldGrant = !account.can_approve_orders;
    return runRequest(
      "update",
      () => deliveryAccessService.setApproval(account.id, shouldGrant),
      shouldGrant ? "Đã cấp quyền duyệt đơn." : "Đã thu hồi quyền duyệt đơn.",
    );
  }

  function grantShipper() {
    return runRequest("update", () => deliveryAccessService.grantShipper(account.id), "Đã cấp vai trò Shipper.");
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
    isSaving: pendingAction === "update",
    isConfirmingShipper,
    canGrantShipper: account?.role === "customer" && account.status === 1,
    findAccount,
    toggleApproval,
    grantShipper,
    openShipperConfirmation,
    closeShipperConfirmation,
  };
}
