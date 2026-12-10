import type { Metadata } from "next";
import WidgetPreview from "./WidgetPreview";

export const metadata: Metadata = {
  title: "Preview widget · Bagdja Console",
  robots: { index: false, follow: false },
};

/** Loaded in an iframe by Knowledge › Widget: an empty page with only the widget being edited. */
export default function WidgetPreviewPage() {
  return <WidgetPreview />;
}
