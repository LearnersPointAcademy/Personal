import { redirect } from "next/navigation";

export default function ChrPage() {
  // Serve the copied HTML snapshot from /public/chrp/index.html
  redirect("/chrp/index.html");
}

