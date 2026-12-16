// Sana's task while the page moves: the same plan as in the conversation (src/lib/tasks.ts), in a strip at the
// bottom of the screen like the tour's caption bar, so the visitor sees each step as it happens. It shows only
// while her place in the hero and the conversation are out of view (they show the task themselves), and stays
// 6 s after the task ends.

import { useEffect, useState } from "react";
import { useConvState } from "../lib/conversation";
import { useSana } from "../lib/sana";
import { TaskView } from "./SanaParts";

const LINGER = 6000;

export function SanaTask() {
  const { msgs } = useConvState();
  const { open, hero } = useSana();
  const task = [...msgs].reverse().find((m) => m.from === "sana" && "kind" in m && m.kind === "task");
  const t = task && "kind" in task && task.kind === "task" ? task : null;
  const [, tick] = useState(0);

  // Re-render once the linger time is over.
  const endedAt = t?.endedAt;
  useEffect(() => {
    if (!endedAt) return;
    const left = endedAt + LINGER - Date.now();
    if (left <= 0) return;
    const id = setTimeout(() => tick((n) => n + 1), left);
    return () => clearTimeout(id);
  }, [endedAt]);

  const live = t && (t.status === "running" || (t.endedAt && Date.now() - t.endedAt < LINGER));
  if (!t || !live || open || hero) return null;
  return (
    <div className="tour-cap task-cap" role="region" aria-label={t.intro}>
      <TaskView m={t} />
    </div>
  );
}
