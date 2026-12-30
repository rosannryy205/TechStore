import { useState, useEffect } from "react";
import { attributeService } from "@/services/api/admin/attributeService";

const EMPTY_FORM = { name: "", displayName: "", values: "" };

export function useAdminAttributes() {
  const [attributes, setAttributes] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [loadError, setLoadError] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [error, setError] = useState(null);
  const [notification, setNotification] = useState({
    isOpen: false,
    message: "",
    type: "success",
  });

  const [formData, setFormData] = useState(EMPTY_FORM);

  useEffect(() => {
    let ignore = false;
    const loadAttributes = async () => {
      try {
        const attributes = await attributeService.getAttributes();
        if (!ignore) {
          setAttributes(attributes);
          setLoadError(null);
        }
      } catch (failure) {
        if (!ignore) setLoadError(failure.message);
      }
    };
    loadAttributes();
    return () => {
      ignore = true;
    };
  }, [reloadKey]);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const closeNotification = () => {
    setNotification((prev) => ({ ...prev, isOpen: false }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const name = formData.name.trim();
    const displayName = formData.displayName.trim();
    const options = formData.values.split(",").map((value) => value.trim()).filter(Boolean);
    if (!name || !displayName || !options.length) {
      setError("Nhập mã, nhãn và ít nhất một giá trị thuộc tính.");
      return;
    }
    if (options.some((value) => value.length > 100)) {
      setError("Mỗi giá trị thuộc tính tối đa 100 ký tự.");
      return;
    }
    setError(null);
    setIsLoading(true);

    try {
      await attributeService.createAttribute({ name, display_name: displayName, options });
      setFormData(EMPTY_FORM);
      setReloadKey((key) => key + 1);

      setNotification({
        isOpen: true,
        message: "Thêm thuộc tính thành công!",
        type: "success",
      });
    } catch (err) {
      setError(err?.payload?.errors?.[0]?.msg || err?.message || "Lỗi khi lưu thuộc tính");
    } finally {
      setIsLoading(false);
    }
  };

  return {
    attributes,
    loadError,
    isLoading,
    error,
    notification,
    closeNotification,
    formData,
    handleInputChange,
    handleSubmit,
  };
}
