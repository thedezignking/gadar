import Image from "next/image";
import Link from "next/link";
import "./auth.css";
export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <main className="auth-shell">
      <div className="auth-art">
        <Link href="/" className="brand">
          Gadar
        </Link>
        <div className="auth-scene">
          <h2>
            Good things
            <br />
            happen together.
          </h2>
          <Image
            src="/art/friends.webp"
            alt=""
            width={1080}
            height={720}
            preload
            unoptimized
          />
        </div>
      </div>
      <section>{children}</section>
    </main>
  );
}
