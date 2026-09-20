import * as React from 'react';

/**
 * A stable object URL for a local `File`, revoked when the file changes or the
 * component unmounts.
 *
 * A browser preview of a not-yet-uploaded file has to come from
 * `URL.createObjectURL`, and every such URL pins the file's bytes in memory until
 * it is revoked. This hook puts the create and the revoke in one place so no
 * screen can add a preview and forget the cleanup.
 */
export function useObjectUrl(file: File | null): string | null {
  const [url, setUrl] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (!file) {
      setUrl(null);
      return;
    }

    const objectUrl = URL.createObjectURL(file);
    setUrl(objectUrl);

    return () => URL.revokeObjectURL(objectUrl);
  }, [file]);

  return url;
}
