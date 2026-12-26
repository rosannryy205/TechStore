import { ADMIN_TASKS } from "@/utils/adminTaskAccess";

export default function StaffTaskChoices({ selected, onToggle, disabled }) {
  return (
    <fieldset disabled={disabled}>
      <legend className="font-semibold">Vai trò tác vụ</legend>
      <div className="grid gap-x-2 min-[420px]:grid-cols-2">
        {ADMIN_TASKS.map(({ id, label }) => (
          <label key={id} className="flex min-h-11 items-center gap-2 text-sm">
            <input
              type="checkbox"
              name="staff_task_roles"
              value={id}
              checked={selected.includes(id)}
              onChange={() => onToggle(selected.includes(id) ? selected.filter((item) => item !== id) : [...selected, id])}
              className="accent-[#0066cc] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0071e3]"
            />
            {label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
