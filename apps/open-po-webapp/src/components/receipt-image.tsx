"use client";

import { useEffect, useState } from "react";
import { fetchOrderReceiptBlob } from "@/lib/api";

interface ReceiptImageProps {
  orderId: string;
  cacheBuster?: string | number | null;
  guestToken?: string | null;
  alt: string;
  className?: string;
}

/**
 * Renders an authenticated order payment receipt by fetching it with header
 * credentials (`Authorization: Bearer` or `X-Guest-Order-Token`) and binding a
 * revoked-on-unmount Blob URL, preventing JWT exposure in URL query strings.
 */
export function ReceiptImage({
  orderId,
  cacheBuster,
  guestToken,
  alt,
  className,
}: ReceiptImageProps) {
  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    let createdUrl: string | null = null;
    setFailed(false);

    fetchOrderReceiptBlob(orderId, { cacheBuster, guestToken })
      .then((blob) => {
        if (!active) return;
        createdUrl = URL.createObjectURL(blob);
        setBlobUrl(createdUrl);
      })
      .catch(() => {
        if (active) setFailed(true);
      });

    return () => {
      active = false;
      if (createdUrl) {
        URL.revokeObjectURL(createdUrl);
      }
    };
  }, [orderId, cacheBuster, guestToken]);

  if (failed || !blobUrl) {
    return null;
  }

  return <img src={blobUrl} alt={alt} className={className} />;
}
