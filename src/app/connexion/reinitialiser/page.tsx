import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { ResetPasswordPanel } from "./reset-password-panel";

type ResetPageProps = {
  searchParams: Promise<{ token?: string; error?: string }>;
};

export default function ResetPasswordPage({ searchParams }: ResetPageProps) {
  return <main className="auth-visual-page">
    <Image src="/hero-communaute-mixte.webp" alt="Un groupe de jeunes femmes partage un moment joyeux autour de la Bible" fill priority sizes="100vw" className="auth-visual-image" />
    <div className="auth-visual-shade" />
    <Link href="/" className="auth-visual-brand"><Image src="/logo-coeur-de-disciple.png" alt="" width={54} height={54}/><span>Cœur de Disciple</span></Link>
    <section className="auth-visual-story" aria-label="Présentation"><p className="home-kicker home-kicker-light">Un accès qui vous appartient</p><h2>Reprenez votre parcours.<br/><em>En toute confiance.</em></h2><p>Définissez un mot de passe sécurisé sans perdre votre connexion Google.</p></section>
    <section className="auth-panel-wrap"><Suspense fallback={<div className="auth-card">Chargement…</div>}><ResetPasswordContent searchParams={searchParams}/></Suspense></section>
  </main>;
}

async function ResetPasswordContent({ searchParams }: ResetPageProps) {
  const params = await searchParams;
  return <ResetPasswordPanel token={params.token} invalidToken={Boolean(params.error)}/>;
}
