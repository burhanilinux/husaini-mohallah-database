import { useEffect, useState } from "react";
import { getPhotoUrl } from "./storage.js";

interface PhotoUrlState {
  value: string | null;
  url: string | null;
}

// Returns a displayable (signed) URL for a stored photo value, or null while loading.
export function usePhotoUrl(
  value: string | null | undefined,
): string | null {
  const [state, setState] = useState<PhotoUrlState>({
    value: null,
    url: null,
  });

  useEffect(
    function () {
      if (!value) return undefined;
      let active = true;
      getPhotoUrl(value).then(function (url: string | null) {
        if (active) setState({ value, url: url || value });
      });
      return function () {
        active = false;
      };
    },
    [value],
  );

  return value && state.value === value ? state.url : null;
}
