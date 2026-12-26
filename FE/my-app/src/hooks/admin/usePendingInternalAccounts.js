import { useEffect, useRef, useState } from "react";
import { deliveryAccessService } from "@/services/api/admin/deliveryAccessService";

export function usePendingInternalAccounts(refreshCount) {
  const [accounts, setAccounts] = useState(null);
  const [listError, setListError] = useState("");
  const [reloadCount, setReloadCount] = useState(0);
  const [selectedAccount, setSelectedAccount] = useState(null);
  const [profile, setProfile] = useState(null);
  const [detailError, setDetailError] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const listRequest = useRef(null);
  const detailRequest = useRef(null);
  const approvalRequest = useRef(null);

  useEffect(() => {
    const controller = new AbortController();
    listRequest.current = controller;
    deliveryAccessService.getPendingAccounts(controller.signal)
      .then((pendingAccounts) => {
        if (!controller.signal.aborted) {
          setListError("");
          setAccounts(pendingAccounts);
        }
      })
      .catch((error) => {
        if (!controller.signal.aborted) setListError(error.message);
      })
      .finally(() => {
        if (listRequest.current === controller) listRequest.current = null;
      });
    return () => controller.abort();
  }, [reloadCount, refreshCount]);

  useEffect(() => () => {
    detailRequest.current?.abort();
    approvalRequest.current?.abort();
  }, []);

  function reloadAccounts() {
    setAccounts(null);
    setListError("");
    setReloadCount((count) => count + 1);
  }

  function closeProfile() {
    detailRequest.current?.abort();
    setSelectedAccount(null);
    setProfile(null);
    setDetailError("");
  }

  function removeAccount(id) {
    closeProfile();
    if (listRequest.current) {
      listRequest.current.abort();
      reloadAccounts();
    } else {
      setAccounts((previous) => previous?.filter((account) => account.id !== id));
    }
  }

  async function openProfile(account) {
    if (approvalRequest.current) return;
    detailRequest.current?.abort();
    const controller = new AbortController();
    detailRequest.current = controller;
    setSelectedAccount(account);
    setProfile(null);
    setDetailError("");
    setFeedback(null);

    try {
      const profile = await deliveryAccessService.getPendingAccount(account.id, controller.signal);
      if (!controller.signal.aborted) setProfile(profile);
    } catch (error) {
      if (controller.signal.aborted) return;
      if (error.status === 404) {
        removeAccount(account.id);
        setFeedback({ type: "error", message: "Hồ sơ không còn chờ phê duyệt." });
      } else {
        setDetailError(error.message);
      }
    }
  }

  async function approveProfile(role, roles) {
    if (!profile || approvalRequest.current || (role === "staff" && !roles.length)) return;
    const controller = new AbortController();
    approvalRequest.current = controller;
    setIsSaving(true);
    setFeedback(null);

    try {
      const approved = await deliveryAccessService.approvePendingAccount(profile.id, role, roles, controller.signal);
      if (controller.signal.aborted) return;
      removeAccount(profile.id);
      setFeedback({ type: "success", message: `Đã phê duyệt hồ sơ ${approved.email}.` });
    } catch (error) {
      if (controller.signal.aborted) return;
      if (error.status === 404 || error.status === 409) {
        removeAccount(profile.id);
        setFeedback({
          type: "error",
          message: error.status === 409 ? "Hồ sơ đã được xử lý ở phiên khác." : "Hồ sơ không còn chờ phê duyệt.",
        });
      } else {
        setFeedback({ type: "error", message: error.message });
      }
    } finally {
      approvalRequest.current = null;
      if (!controller.signal.aborted) setIsSaving(false);
    }
  }

  return { accounts, listError, selectedAccount, profile, detailError, isSaving, feedback, reloadAccounts, openProfile, closeProfile, approveProfile };
}
