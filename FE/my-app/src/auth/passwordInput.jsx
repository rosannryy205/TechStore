import { EyeIcon, EyeSlashIcon } from "@heroicons/react/24/outline";
import { useState } from "react";
import { useAuthModal } from "../contexts/authModalContext";

export default function PasswordInput({ id, className, passwordLabel = "mật khẩu", ...inputProps }) {
  const { isOpen } = useAuthModal();
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);

  const VisibilityIcon = isPasswordVisible ? EyeSlashIcon : EyeIcon;

  return (
    <div className="relative">
      <input
        {...inputProps}
        id={id}
        type={isPasswordVisible ? "text" : "password"}
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        className={`${className} w-full pr-11 [&::-ms-reveal]:hidden`}
      />
      <button
        type="button"
        disabled={!isOpen}
        aria-label={`${isPasswordVisible ? "Ẩn" : "Hiện"} ${passwordLabel}`}
        aria-controls={id}
        onClick={() => setIsPasswordVisible((isVisible) => !isVisible)}
        className="absolute inset-y-0 right-0 flex size-11 cursor-pointer items-center justify-center rounded-full text-[#0066cc] active:scale-95 focus-visible:outline-2 focus-visible:-outline-offset-3 focus-visible:outline-[#0071e3]"
      >
        <VisibilityIcon aria-hidden="true" className="size-5" />
      </button>
    </div>
  );
}
