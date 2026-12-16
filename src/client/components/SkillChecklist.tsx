import type { Skill } from "../types";

interface SkillChecklistProps {
  skills: Skill[];
  selected: number[];
  onChange: (ids: number[]) => void;
  emptyHint?: string;
}

export function SkillChecklist({
  skills,
  selected,
  onChange,
  emptyHint = "Belum ada keterampilan. Tambahkan terlebih dahulu di menu Skills.",
}: SkillChecklistProps) {
  if (skills.length === 0) {
    return <div className="text-muted small">{emptyHint}</div>;
  }

  return (
    <div className="d-flex flex-wrap gap-2">
      {skills.map((skill) => {
        const checked = selected.includes(skill.id);
        return (
          <label
            key={skill.id}
            className={`skill-toggle btn btn-sm ${checked ? "btn-primary" : "btn-outline-secondary"}`}
          >
            <input
              type="checkbox"
              className="visually-hidden"
              checked={checked}
              onChange={() => {
                if (checked) onChange(selected.filter((id) => id !== skill.id));
                else onChange([...selected, skill.id]);
              }}
            />
            {skill.name}
          </label>
        );
      })}
    </div>
  );
}
