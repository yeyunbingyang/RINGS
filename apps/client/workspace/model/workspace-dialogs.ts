const focusable =
  "button, input, select, textarea, a[href], summary, [tabindex]";

function canFocus(element: HTMLElement) {
  return (
    !element.matches(":disabled") &&
    !element.closest("[inert]") &&
    element.getClientRects().length > 0 &&
    getComputedStyle(element).visibility === "visible"
  );
}

function tabStops(dialog: HTMLElement) {
  return [...dialog.querySelectorAll<HTMLElement>(focusable)].filter(
    (element) => element.tabIndex >= 0 && canFocus(element),
  );
}

export function createWorkspaceDialogs(app: HTMLElement) {
  const dialogs = [
    ...document.querySelectorAll<HTMLElement>(".modal-backdrop, #focusOverlay"),
  ];
  const stack: { dialog: HTMLElement; opener: HTMLElement | null }[] = [];

  function updateInert() {
    const active = stack.at(-1)?.dialog;
    app.inert = Boolean(active);
    for (const dialog of dialogs)
      dialog.inert = Boolean(active && dialog !== active);
  }

  function restoreFocus(opener: HTMLElement | null) {
    if (opener && canFocus(opener)) {
      opener.focus({ preventScroll: true });
      return;
    }
    const active = stack.at(-1)?.dialog;
    if (active) (tabStops(active)[0] ?? active).focus({ preventScroll: true });
    else
      app
        .querySelector<HTMLElement>('[aria-current="page"]')
        ?.focus({ preventScroll: true });
  }

  document.addEventListener("keydown", (event) => {
    const active = stack.at(-1)?.dialog;
    if (
      !active ||
      event.key !== "Tab" ||
      document.querySelector("dialog:modal")
    )
      return;
    const stops = tabStops(active);
    const first = stops[0] ?? active;
    const last = stops.at(-1) ?? active;
    const current = document.activeElement;
    if (
      stops.length &&
      stops.includes(current as HTMLElement) &&
      current !== (event.shiftKey ? first : last)
    )
      return;
    event.preventDefault();
    (event.shiftKey ? last : first).focus();
  });

  return {
    open(dialog: HTMLElement) {
      if (stack.some((entry) => entry.dialog === dialog)) return;
      const focused = document.activeElement;
      const opener =
        focused instanceof HTMLElement && focused !== document.body
          ? focused
          : null;
      stack.push({ dialog, opener });
      dialog.classList.add("open");
      dialog.tabIndex = -1;
      updateInert();
      (tabStops(dialog)[0] ?? dialog).focus({ preventScroll: true });
    },
    close(dialog: HTMLElement) {
      const index = stack.findIndex((entry) => entry.dialog === dialog);
      if (index < 0) return;
      const wasActive = index === stack.length - 1;
      const [entry] = stack.splice(index, 1);
      dialog.classList.remove("open");
      updateInert();
      if (wasActive) restoreFocus(entry.opener);
    },
    closeModals() {
      const index = stack.findIndex(({ dialog }) =>
        dialog.classList.contains("modal-backdrop"),
      );
      if (index < 0) return;
      const opener = stack[index].opener;
      for (const { dialog } of stack.splice(index))
        dialog.classList.remove("open");
      updateInert();
      restoreFocus(opener);
    },
  };
}
