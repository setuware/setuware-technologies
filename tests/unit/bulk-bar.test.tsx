import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { BulkBar } from "@/components/admin/bulk-bar";
import { TaskBulkBar } from "@/components/admin/task-bulk";

const duplicateRows = () => (
  <>
    <input type="checkbox" name="ids" value="task-1" aria-label="Desktop task 1" />
    <input type="checkbox" name="ids" value="task-1" aria-label="Mobile task 1" />
    <input type="checkbox" name="ids" value="task-2" aria-label="Task 2" />
  </>
);

describe("bulk selection", () => {
  it.each([
    ["BulkBar", <BulkBar key="bulk" statuses={["open"]} />],
    ["TaskBulkBar", <TaskBulkBar key="tasks" team={[]} canAssign={false} me={1} />],
  ])("%s synchronizes duplicate row checkboxes before submission", (_name, bar) => {
    const { container } = render(
      <form>
        {duplicateRows()}
        {bar}
      </form>,
    );
    const form = container.querySelector("form")!;

    fireEvent.click(screen.getByRole("checkbox", { name: "Select all" }));
    expect(screen.getByText("2 selected")).toBeInTheDocument();
    expect(new FormData(form).getAll("ids")).toEqual(["task-1", "task-1", "task-2"]);

    fireEvent.click(screen.getByRole("checkbox", { name: "Mobile task 1" }));

    expect(screen.getByText("1 selected")).toBeInTheDocument();
    expect(screen.getByRole("checkbox", { name: "Desktop task 1" })).not.toBeChecked();
    expect(new FormData(form).getAll("ids")).toEqual(["task-2"]);
  });
});
