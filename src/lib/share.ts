import { toast } from "sonner";

/** Native share sheet where available, otherwise copy the link. */
export async function share(title: string, path: string) {
  const url = `${location.origin}${path}`;
  try {
    if (navigator.share) return await navigator.share({ title, url });
    await navigator.clipboard.writeText(url);
    toast.success("Link copied");
  } catch {
    /* cancelled */
  }
}
