import { createEffect } from "solid-js";

/** Registers a label part's id with its root while mounted, like Base UI's useRegisteredLabelId. */
export function useRegisteredLabelId(
  id: () => string,
  setLabelId: (id: string | undefined) => void,
) {
  createEffect(id, (current) => {
    setLabelId(current);
    return () => setLabelId(undefined);
  });
}
