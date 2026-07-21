import { redirect, permanentRedirect } from "next/navigation";

export default function ConceptsPage() {
  permanentRedirect("/patterns");
}
