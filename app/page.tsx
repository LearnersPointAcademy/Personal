import Link from "next/link";

export default function Home() {
  return (
    <main style={{ padding: 24, fontFamily: "system-ui, Arial, sans-serif" }}>
      <h1 style={{ marginTop: 0 }}>CHRP page redesign workspace</h1>
      <p>
        Open the copied CHRP page snapshot here (served by Next.js from{" "}
        <code>public/chrp/index.html</code>):
      </p>
      <ul>
        <li>
          <Link href="/certified-human-resource-practitioner--chrp">
            /certified-human-resource-practitioner--chrp
          </Link>
        </li>
      </ul>
    </main>
  );
}

